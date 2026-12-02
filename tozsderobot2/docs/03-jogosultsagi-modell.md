# 03 – Jogosultsági modell és jóváhagyási határok

## 1. Szerepkörök

| Szerepkör | Ki/mi | Hitelesítés | Jogosultságok | Jóváhagyhat? |
|---|---|---|---|---|
| `owner` – Tulajdonos | egyetlen ember | jelszó + kötelező TOTP-MFA, munkamenet-süti, CSRF | minden | **Igen**, csak friss TOTP-kóddal |
| `dev_service` – Fejlesztési szolgáltatás | worker | belső (DB), API-token scope-pal | `tasks:read`, `jobs:execute` | Nem |
| `ai_analyst` – AI-elemző | OpenAI-integráció / külső elemző | API-token | `tasks:read`, `analysis:write` (csak javaslat) | Nem |
| `monitoring` – Rendszerfelügyelet | monitorozó ügynök | API-token | `tasks:read`, `system:read` | Nem |
| `trading_sim` – Kereskedési szimulátor | 5. fázis | API-token | (még nincs) | Nem |

- Tulajdonosi fiók API-tokennel **nem** használható; szolgáltatásfiók jelszóval nem tud bejelentkezni.
- Szolgáltatásfiók-token csak a szerepköréhez engedélyezett scope-okat kaphatja, lejárati idővel, visszavonhatóan.

## 2. Mi számít hiteles tulajdonosi jóváhagyásnak?

**Kizárólag** a webes felületen, MFA-val megerősített tulajdonosi munkamenetben, a művelethez külön megadott
**friss (még fel nem használt) TOTP-kóddal** leadott jóváhagyás. A rendszer ilyenkor:

1. kiszámítja a feladat-specifikáció kanonikus SHA-256 hash-ét (cím, leírás, utasítás, elfogadási feltételek,
   kockázati szint, engedélyezett útvonalak, alapág);
2. létrehoz egy `approvals` rekordot (feladat, típus, hash, jóváhagyó, lejárat – alapból 24 óra);
3. HMAC-SHA256-tal aláírja egy csak a szerveren ismert kulccsal (`TR_APPROVAL_SIGNING_KEY`);
4. auditnaplóba írja.

A worker **minden futás előtt** újraellenőrzi: aláírás, lejárat, visszavonás, egyszeri felhasználás,
a jelenlegi specifikáció hash-e, és hogy a jóváhagyó aktív tulajdonos. Bármely eltérés → a futás tilos,
hibajegy keletkezik.

**Nem** jóváhagyás: ChatGPT-beszélgetés szövege, Drive-fájl, e-mail, API-üzenet, AI-elemzés tartalma
(még ha „jóváhagyom" szerepel is benne), szolgáltatásfiók kérése. Ezt automatizált teszt ellenőrzi
(`test_service_token_cannot_approve`).

## 3. Jóváhagyási határok (18/8. nyitott döntés – javasolt alapértelmezés)

| Kockázati szint | Példa útvonalak | Automatikus Claude Code-futás jóváhagyás után |
|---|---|---|
| `low` | `docs/**`, `**/tests/**` | Igen |
| `medium` | admin backend/frontend kód (nem védett útvonal) | Igen |
| `high` | `backend/alembic/**` (migráció), `backend/app/ml/**`, `backend/app/market_data/**`; **üres útvonallista** | Igen (szabályzatban kikapcsolható) |
| `critical` | `backend/app/risk/**`, `backend/app/trading/**`, `security.py`, `policy.py`, `audit.py`, `executor/**`, `infra/**`, `docker-compose*.yml`, `.github/**` | **Soha** – kézi fejlesztés és felülvizsgálat |

- A kockázati szintet a rendszer az útvonalakból számolja; a tulajdonos emelheti, de a számított minimum alá nem mehet.
- **Tiltott fájlok** (semmilyen jóváhagyással): `.env`, `*.pem`, `*.key`, `secrets/`.
- A futás **után** a ténylegesen módosított fájlokat újra ellenőrzi: engedélyezett útvonalon kívüli,
  tiltott vagy magasabb szintet igénylő fájl → a teljes módosítás elvetve, a feladat Sikertelen.
- Feladatonként max. 2 próbálkozás, havonta max. 200 futás (szabályzatban állítható, TOTP-pal).
- **Élesítés** (merge a fő ágra) mindig külön, TOTP-val megerősített jóváhagyás. A 2. fázisban a merge
  GitHub pull requesten át, kézzel történik; a rendszer az aláírt döntést és a commit azonosítóját rögzíti.

## 4. Munkamenet-biztonság

- Argon2id jelszóhash, min. 12 karakter, kis/nagybetű + szám.
- 5 sikertelen próbálkozás → 15 perc zárolás (jelszó és TOTP külön is számít).
- TOTP-kód újrahasználás elleni védelem (utolsó felhasznált időlépés tárolva).
- Munkamenet: HttpOnly, Secure, SameSite=Strict süti; 8 óra abszolút, 30 perc tétlenségi lejárat;
  MFA után új munkamenet-azonosító; jelszócsere minden más munkamenetet visszavon.
- CSRF-token minden állapotmódosító kérésnél.
