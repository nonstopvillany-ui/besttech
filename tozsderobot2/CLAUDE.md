# TŐZSDEROBOT 2.0 – szabályok Claude Code számára

Ez a projekt a TŐZSDEROBOT 2.0 önállóan tanuló, **kizárólag PAPER (virtuális)** kereskedési rendszere.
A teljes követelményspecifikáció: `docs/projektterv.md`. Kommunikáció és dokumentáció: **magyarul**.

## Alapelvek (kötelező)
1. **Előbb a biztonságos fejlesztési platform, utána az AI-kereskedési rendszer.** Kereskedési algoritmust,
   kockázati modult vagy modellkódot csak akkor írj, ha a tulajdonos kifejezetten kéri, és az admin/fejlesztési
   központ már működik.
2. Valós pénzes (LIVE) kereskedést engedélyező kódot **soha** ne írj.
3. A régi TŐZSDEROBOT-hoz (kód, adatbázis, futó szolgáltatások), a Proxmox-hoszthoz és a Mester ERP-hez
   **ne nyúlj**. Éles rendszert csak a tulajdonos külön jóváhagyásával módosíts.
4. Titkot (.env, kulcs, jelszó) ne commitolj, ne írj ki naplóba, ne másolj chatbe.
5. Minden változáshoz automatizált teszt. A `make test` maradjon zöld.
6. Minden fejlesztési szakasz végén: magyar állapotjelentés (`docs/00-allapotjelentes.md`), tesztösszesítő,
   javasolt következő lépés.

## Szerkezet
- `backend/` – FastAPI + SQLAlchemy + Alembic. Tesztek: `cd backend && pytest`.
- `frontend/` – React + TypeScript + Vite. `npm run typecheck && npm test && npm run build`.
- `infra/` – Docker, LiteLLM, Caddy, Claude Code runner, telepítő/mentési szkriptek.
- `docs/` – terv, architektúra, jogosultságok, biztonság, telepítés.

## Biztonsági invariánsok (ne gyengítsd)
- Jóváhagyni csak MFA-val hitelesített tulajdonos tud, művelet-szintű friss TOTP-kóddal.
- A jóváhagyás a feladat-specifikáció hash-éhez kötött és HMAC-kel aláírt; a worker futás előtt újraellenőrzi.
- A `critical` kockázati szint (kockázatkezelés, kereskedés, biztonság, végrehajtó, infra, CI) soha nem
  automatizálható (`backend/app/policy.py`).
- Szolgáltatásfiók (AI-elemző, worker, monitorozás) nem kaphat jóváhagyási jogot.
- Az auditnapló hash-láncolt, csak hozzáfűzhető.
