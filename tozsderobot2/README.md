# TŐZSDEROBOT 2.0 – Admin és AI-fejlesztési központ

Önállóan tanuló AI-kereskedési rendszer, **első kiadás: kizárólag PAPER (virtuális) kereskedés**.

A projekt alapelve: **előbb a biztonságos fejlesztési platform, utána az AI-kereskedési rendszer.**
Ez a kódbázis ezért az első működő modult tartalmazza: a webes **Admin és AI-fejlesztési központot**
(a projektterv 2. fázisa), valamint a 0–1. fázis terveit és szkriptjeit.

## Mi működik most

| Terület | Állapot |
|---|---|
| Tulajdonosi bejelentkezés jelszó + kötelező TOTP-MFA-val, zárolás, munkamenet-kezelés, CSRF | ✅ |
| Fejlesztési feladatok 11 státusszal, idővonallal | ✅ |
| OpenAI-elemzés a LiteLLM-átjárón át (javaslat, külön alkalmazandó), havi költségkeret | ✅ |
| Hitelesített jóváhagyás: friss TOTP + specifikáció-hash + HMAC-aláírás, módosításkor érvénytelenül | ✅ |
| Jóváhagyási szabályzat (kockázati szintek, védett/tiltott útvonalak, próbálkozási és havi keret) | ✅ |
| Végrehajtási sor + worker; Claude Code elkülönített Docker-konténerben, saját git-ágon | ✅ (szimulált módban tesztelve) |
| Szabálysértés-ellenőrzés a módosított fájlokon, automatikus tesztfuttatás, tesztjelentés | ✅ |
| Külön élesítési jóváhagyás, kiadáskezelés, hibajegyek, AI-költségek, hash-láncolt auditnapló | ✅ |
| Szolgáltatásfiókok szűkített jogosultsággal (AI-elemző, worker, monitorozás) | ✅ |
| Magyar nyelvű, reszponzív webes felület | ✅ |
| Piaci adatgyűjtés, XGBoost/River, PAPER kereskedés | ⏳ 3–5. fázis (szándékosan még nem) |

## Gyors indítás fejlesztői gépen

```bash
cd backend && uv venv && uv pip install -e '.[dev]'
.venv/bin/python -m app.cli init-db
.venv/bin/python -m app.cli create-owner tulaj
.venv/bin/uvicorn app.main:app --reload --port 8000
# másik terminálban:
.venv/bin/python -m app.worker
# harmadikban:
cd ../frontend && npm install && npm run dev   # http://localhost:5173
```

Alapértelmezésben `TR_EXECUTOR_MODE=fake` és `TR_AI_GATEWAY_MODE=fake`: semmilyen külső API-t nem hív,
a Claude Code-futást szimulálja.

## Telepítés a saját Proxmox-szerverre

Lépésről lépésre: [`docs/06-telepitesi-utmutato.md`](docs/06-telepitesi-utmutato.md).

## Dokumentáció

| Fájl | Tartalom |
|---|---|
| [docs/00-allapotjelentes.md](docs/00-allapotjelentes.md) | Állapotjelentés, tesztösszesítő, következő lépések |
| [docs/01-infrastruktura-felmeres.md](docs/01-infrastruktura-felmeres.md) | 0. fázis: Proxmox-felmérés, VM-terv, Mester ERP védelme |
| [docs/02-architektura.md](docs/02-architektura.md) | Technológiai architektúra, a négy AI-technológia szerepe |
| [docs/03-jogosultsagi-modell.md](docs/03-jogosultsagi-modell.md) | Szerepkörök, jóváhagyási folyamat és határok |
| [docs/04-biztonsag-es-mentes.md](docs/04-biztonsag-es-mentes.md) | Biztonsági és mentési terv |
| [docs/05-litellm-claude-code-integracio.md](docs/05-litellm-claude-code-integracio.md) | AI Gateway és fejlesztési feladatközvetítő |
| [docs/06-telepitesi-utmutato.md](docs/06-telepitesi-utmutato.md) | Telepítés és helyreállítás |
| [docs/07-adatmodell-es-api.md](docs/07-adatmodell-es-api.md) | Adatbázis és API előzetes szerkezete |
| [docs/08-koltsegbecsles.md](docs/08-koltsegbecsles.md) | Erőforrás- és üzemeltetési költségbecslés |
| [docs/projektterv.md](docs/projektterv.md) | Az eredeti követelményspecifikáció |
