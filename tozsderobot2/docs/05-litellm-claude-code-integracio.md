# 05 – LiteLLM és Claude Code integrációs terv

A terv 6. fejezete szerint két **külön** logikai átjáró van.

## 1. AI API Gateway (LiteLLM)

- Saját üzemeltetésű LiteLLM proxy (`litellm` szolgáltatás), OpenAI-kompatibilis végpont.
- Konfiguráció: `infra/litellm/config.yaml`. Modell-aliasok: `openai-elemzo` (a backend ezt hívja),
  `claude-*` (a Claude Code-futások).
- Kulcsok: a szolgáltatói kulcsok (`OPENAI_API_KEY`, `ANTHROPIC_API_KEY`) csak a LiteLLM-ben vannak.
  A backend és a Claude Code-ügynök **külön LiteLLM virtuális kulcsot** kap, saját havi kerettel:
  ```bash
  curl -s http://litellm:4000/key/generate -H "Authorization: Bearer $LITELLM_MASTER_KEY" \
    -H 'Content-Type: application/json' \
    -d '{"key_alias":"tr2-backend","models":["openai-elemzo"],"max_budget":50,"budget_duration":"30d"}'
  curl -s http://litellm:4000/key/generate -H "Authorization: Bearer $LITELLM_MASTER_KEY" \
    -H 'Content-Type: application/json' \
    -d '{"key_alias":"tr2-agent","max_budget":100,"budget_duration":"30d","rpm_limit":60}'
  ```
- Kettős költségvédelem: (1) LiteLLM globális és kulcsonkénti keret; (2) a backend saját havi kerete
  (`TR_AI_MONTHLY_BUDGET_USD`), amely az `ai_usage` tábla alapján a hívás **előtt** tilt.
- Mérés: a backend minden hívás tokenjeit és a LiteLLM által visszaadott költséget (`x-litellm-response-cost`)
  rögzíti; a felületen: Rendszerfelügyelet → AI-költségek.
- Hibakezelés: időkorlát, 2 újrapróbálkozás (LiteLLM), a hiba naplózva, a feladat visszaáll Piszkozatba.

### OpenAI-szerepek a rendszerben

| Funkció | Hol | Kimenet |
|---|---|---|
| Feladat-specifikáció előkészítése | Feladat → „OpenAI-elemzés kérése" | összefoglaló, Claude Code-utasítás, elfogadási feltételek, kockázat- és útvonaljavaslat, kockázatok, kérdések |
| Tesztjelentés értelmezése | automatikusan minden futás után | összefoglaló, problémák, javaslat, következő lépés |
| Vezetői összefoglalók, stratégiai elemzés | 6. fázis | – |

Az OpenAI kimenete mindig **javaslat**: mezőnként külön kell alkalmazni, és az alkalmazás módosítja a
specifikációt → a korábbi jóváhagyás érvénytelen lesz.

**ChatGPT (webes) vs. OpenAI API:** a webes ChatGPT-beszélgetésben a tulajdonos ötletelhet, a szöveget
bemásolhatja új feladatként – de ez semmilyen jogosultságot nem ad. Ha később külső elemző küld javaslatot,
az `ai_analyst` szolgáltatásfiókkal a `POST /api/tasks/{id}/analyses` végpontra teheti, ami csak javaslat.

## 2. Fejlesztési feladatközvetítő (worker + Claude Code)

```
Jóváhagyott job ─► worker: jóváhagyás újraellenőrzése (aláírás, hash, lejárat, egyszeri)
  ─► friss klón + munkaág ─► Claude Code-konténer (TASK.md, korlátozott eszközök)
  ─► módosított fájlok listája ─► szabályzat-ellenőrzés ─► tesztek (hálózat nélkül)
  ─► commit (+ opcionális push a munkaágra) ─► eredmény, jelentés, tesztjelentés vissza a felületre
  ─► OpenAI-értelmezés ─► tulajdonos: élesítés kérése ─► élesítési jóváhagyás (TOTP) ─► PR merge
```

- Végrehajtó: `backend/app/executor/docker_claude.py`; parancs:
  `claude -p "<TASK.md>" --output-format json --permission-mode acceptEdits --allowedTools … --disallowedTools …`
- Runner image: `infra/claude-runner/Dockerfile` (`make runner-image`). A Claude Code verzióját rögzítsd.
- Az ügynök az `ANTHROPIC_BASE_URL=http://litellm:4000/anthropic` és a `tr2-agent` virtuális kulcs
  (`ANTHROPIC_AUTH_TOKEN`) révén éri el a modellt → a költség a LiteLLM-ben is mérhető és korlátozható.
- **Díjazás (15. fejezet):** automatizált, szerveroldali futtatáshoz Anthropic API-kulcs (használatalapú díj)
  szükséges; a személyes Claude-előfizetés interaktív használatra szól. Élesítés előtt ellenőrizendő az
  aktuális feltételek szerint.
- Bekapcsolás lépései: lásd [06-telepitesi-utmutato.md](06-telepitesi-utmutato.md) 7. pont.
  Addig `TR_EXECUTOR_MODE=fake` (szimulált végrehajtás, a teljes folyamat kipróbálható).

## 3. Mi következik ezen a területen

1. Valódi `docker` végrehajtó próbája egy tesztrepón (`low` kockázatú dokumentációs feladattal).
2. Automatikus PR-nyitás a munkaágról (GitHub App vagy finomhangolt token, csak PR-írási joggal).
3. Élesítési job: az aláírt deploy-jóváhagyás ellenőrzése után merge + konténer-újraépítés, visszaállítási lehetőséggel.
