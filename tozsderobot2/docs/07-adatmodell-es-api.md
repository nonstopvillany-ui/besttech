# 07 – Adatmodell és API (előzetes szerkezet)

## 1. Táblák – 2. fázis (megvalósítva, `backend/app/models.py`, migráció: `alembic/versions/0001_…`)

| Tábla | Tartalom |
|---|---|
| `users` | tulajdonos és szolgáltatásfiókok; szerepkör, Argon2id hash, titkosított TOTP-titok, zárolás |
| `sessions` | munkamenetek (token hash), CSRF-token, MFA-állapot, lejárat |
| `api_tokens` | szolgáltatásfiók-tokenek (hash), scope-ok, lejárat, visszavonás |
| `dev_tasks` | fejlesztési feladatok: specifikáció, kockázat, útvonalak, ágak, státusz, verzió |
| `task_events` | feladat-idővonal (státuszváltások, események) |
| `ai_analyses` | OpenAI-elemzések (feladat-specifikáció, tesztjelentés), költség, alkalmazva-e |
| `approvals` | aláírt jóváhagyások (execute/deploy), spec-hash, lejárat, felhasználás, visszavonás |
| `jobs` | végrehajtási sor + futás eredménye: ág, commit, módosított fájlok, diff, jelentés, szabálysértések |
| `test_reports` | tesztfuttatások eredménye |
| `releases` | verziók/kiadások |
| `incidents` | hibajegyek |
| `ai_usage` | AI-hívások: szolgáltató, modell, cél, token, költség, siker |
| `audit_log` | hash-láncolt auditnapló |
| `settings_kv` | jóváhagyási szabályzat és egyéb beállítások |

## 2. Táblák – későbbi fázisok (terv, még NINCS megvalósítva)

| Fázis | Tábla | Fő mezők |
|---|---|---|
| 3 | `markets` | azonosító, név, típus, adatforrás, aktív |
| 3 | `candles` (Timescale hypertable) | market_id, timeframe (1m/5m/15m/30m), ts, open, high, low, close, volume, source, quality_status |
| 3 | `features` | market_id, timeframe, ts, jellemzővektor (JSONB), feature_set_version |
| 4 | `models` | név, típus (xgboost/river), verzió, artefakt-útvonal, tanítási adatablak, metrikák, státusz (jelölt/aktív/archivált) |
| 4 | `predictions` | market, timeframe, ts, horizon, model_id+verzió, felhasznált jellemzők hash-e, becslés, kalibrált valószínűség, tényleges eredmény, hiba, költséggel korrigált eredmény, lezárva_ts |
| 4 | `learning_events` | modell, megfigyelésszám, metrikák, drift-jelzés |
| 5 | `paper_accounts`, `paper_orders`, `paper_positions`, `paper_trades` | virtuális számla, megbízások, pozíciók, költség/spread/csúszás |
| 5 | `risk_checks` | minden tervezett ügylet kockázati döntése és indoka |
| 5 | `backtests` | paraméterek, walk-forward ablakok, eredmények |

Alapelv: a `predictions` sorát csak a horizont lezárulta után lehet kiértékelni, és tanításra csak lezárt sor
használható (adatszivárgás elleni védelem, 9. fejezet).

## 3. REST API – 2. fázis

Interaktív leírás fejlesztői módban: `/api/docs`.

| Módszer | Útvonal | Jogosultság | Leírás |
|---|---|---|---|
| POST | `/api/auth/login` | – | jelszó → MFA-lépés |
| POST | `/api/auth/mfa/verify` | jelszóval belépett munkamenet | TOTP → teljes munkamenet |
| GET/POST | `/api/auth/mfa/setup`, `/api/auth/mfa/enable` | első belépés | MFA beállítása (QR) |
| GET | `/api/auth/me` | munkamenet | saját adatok, CSRF-token |
| POST | `/api/auth/logout`, `/api/auth/password` | tulajdonos | kijelentkezés, jelszócsere (TOTP) |
| GET/POST | `/api/tasks` | `tasks:read` / tulajdonos | lista (státuszszűrő) / új feladat |
| GET/PATCH | `/api/tasks/{id}` | `tasks:read` / tulajdonos | részletek (idővonal, elemzések, jóváhagyások, futások) / szerkesztés |
| POST | `/api/tasks/{id}/analyze` | tulajdonos | OpenAI-elemzés indítása |
| POST | `/api/tasks/{id}/analyses` | `analysis:write` | külső AI-javaslat (nem jóváhagyás) |
| POST | `/api/tasks/{id}/analyses/{aid}/apply` | tulajdonos | javaslat mezőinek alkalmazása |
| POST | `/api/tasks/{id}/submit` | tulajdonos | jóváhagyásra küldés |
| POST | `/api/tasks/{id}/approve` | tulajdonos + friss TOTP | végrehajtási jóváhagyás + sorba állítás |
| POST | `/api/tasks/{id}/cancel` | tulajdonos | visszavonás a sorból |
| POST | `/api/tasks/{id}/request-deploy`, `/approve-deploy` | tulajdonos (+TOTP) | élesítés |
| POST | `/api/tasks/{id}/reopen`, `/close` | tulajdonos | újranyitás, lezárás |
| GET | `/api/jobs`, `/api/jobs/{id}` | `tasks:read` | végrehajtási sor, futás részletei + tesztek |
| GET/POST | `/api/releases`, `/api/releases/{id}/publish` | tulajdonos (+TOTP) | kiadások |
| GET/POST/PATCH | `/api/incidents` | `system:read` / tulajdonos | hibajegyek |
| GET | `/api/costs/summary` | `system:read` | AI-költségek |
| GET | `/api/audit`, `/api/audit/verify` | tulajdonos | auditnapló, lánc-ellenőrzés |
| GET/PUT | `/api/policy` | tulajdonos (+TOTP) | jóváhagyási szabályzat |
| GET/POST/DELETE | `/api/service-tokens` | tulajdonos (+TOTP) | szolgáltatásfiókok |
| GET | `/api/overview` | `system:read` | áttekintés |
| GET | `/api/health` | – | állapot |
