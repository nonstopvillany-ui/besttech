# 02 – Technológiai architektúra

## 1. Áttekintés

```
                Internet (HTTPS)
                      │
              ┌───────▼────────┐
              │  Caddy (web)   │  automatikus TLS, statikus React-felület, /api → api
              └───────┬────────┘
     ┌────────────────┼──────────────────────────────────────────┐ TR2 VM (Docker Compose)
     │        ┌───────▼────────┐      ┌──────────────┐            │
     │        │ FastAPI (api)  │◄────►│ PostgreSQL + │            │
     │        │ admin + fejl.  │      │ TimescaleDB  │            │
     │        └───────┬────────┘      └──────▲───────┘            │
     │                │ sor (jobs tábla)      │                    │
     │        ┌───────▼────────┐             │                    │
     │        │ worker         │─────────────┘                    │
     │        │ feladatközvet. │──docker run──► Claude Code-konténer (job-onként, eldobható)
     │        └───────┬────────┘                 │ csak tr2_agent_net
     │                │ elemzés                  ▼                │
     │        ┌───────▼────────┐◄────────── LiteLLM (AI Gateway) ──┼──► OpenAI / Anthropic API
     │        │   Redis        │                                   │
     └────────────────────────────────────────────────────────────┘
```

## 2. A négy AI-technológia elkülönítése

| Technológia | Szerep | Hol fut | Mikor |
|---|---|---|---|
| **XGBoost** | Piaci előrejelzés (numerikus gyertyaadatok) | helyi Python-könyvtár, a `backend/app/ml/` modulban | 4. fázis |
| **River** | Folyamatos (online) tanulás, drift-felismerés | helyi Python-könyvtár, külön worker-sor | 4. fázis |
| **OpenAI** | Elemző és fejlesztéstervező: feladat-specifikáció, tesztjelentés-értelmezés, vezetői összefoglalók | API, **csak a LiteLLM-en át** | 2. fázistól (most) |
| **Claude Code** | AI-programfejlesztő | elkülönített Docker-konténer, job-onként; Anthropic API a LiteLLM-en át | 2. fázistól (most) |

Az XGBoost és a River nem megy át a LiteLLM-en (helyi könyvtárak). A LiteLLM csak a nyelvimodell-API-kat egységesíti.

## 3. Komponensek

- **Backend (`backend/`)** – Python 3.12, FastAPI, SQLAlchemy 2, Alembic, Pydantic. Modulok:
  `security` (jelszó, TOTP, titkosítás, aláírás), `audit` (hash-lánc), `policy` (jóváhagyási határok),
  `workflow` (állapotgép), `services` (jóváhagyás, sorba állítás), `ai_gateway` (LiteLLM-kliens, keret),
  `executor` (Claude Code-végrehajtó), `worker` (sorfeldolgozó).
- **Frontend (`frontend/`)** – React + TypeScript + Vite, magyar nyelvű, reszponzív.
- **Adatbázis** – PostgreSQL 16 TimescaleDB-bővítménnyel (az idősoros piaci adatok a 3. fázisban).
- **Sor** – a fejlesztési feladatok sora a PostgreSQL `jobs` táblájában van (`SELECT … FOR UPDATE SKIP LOCKED`).
  Indok: tranzakcionálisan együtt mozog a jóváhagyással és az auditnaplóval, nem veszhet el, könnyen
  auditálható. A Redis a LiteLLM gyorsítótára/limitjei számára fut, és a 3–4. fázis nagy áteresztőképességű
  sorai (adatgyűjtés, tanítás) számára előkészített.
- **Külön feladatsorok (16. fejezet):** az API, a fejlesztési worker és a későbbi adatgyűjtő/tanító workerek
  külön konténerekben futnak, így egyik leállása nem állítja le a többit.

## 4. Fejlesztési feladat életciklusa

```
Piszkozat ─► Elemzés alatt ─► Piszkozat (javaslat alkalmazása) ─► Jóváhagyásra vár
   ─► [tulajdonos: friss TOTP] Jóváhagyva ─► Várakozik ─► Folyamatban ─► Tesztelés alatt
   ─► Elkészült ─► Élesítésre vár ─► [tulajdonos: friss TOTP] Lezárva
                  ╰► Sikertelen (szabálysértés, ügynökhiba, bukott teszt, érvénytelen jóváhagyás)
```

Részletes szabályok: `backend/app/workflow.py`, jogosultságok: [03-jogosultsagi-modell.md](03-jogosultsagi-modell.md).

## 5. Telepítési környezetek

| Környezet | Hol | Végrehajtó | AI Gateway |
|---|---|---|---|
| Fejlesztői | fejlesztő gépe / felhőmunkamenet | `fake` | `fake` |
| Teszt (CI) | GitHub Actions | `fake` | `fake` |
| Éles | TR2 VM a Proxmoxon | `fake` → `docker` a runner beállítása után | `litellm` |
