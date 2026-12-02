# 00 – Állapotjelentés

**Dátum:** 2026. december 2. · **Szakasz:** 0–1. fázis tervei + 2. fázis (Admin és AI-fejlesztési központ) alapja
**Verzió:** 0.1.0 · **Mód:** kizárólag PAPER, kereskedési kód még nincs

## 1. Elkészült

**Admin és AI-fejlesztési központ (2. fázis) – működő, tesztelt:**
- Tulajdonosi bejelentkezés: jelszó + kötelező TOTP-MFA (QR-kódos beállítás), zárolás, CSRF, munkamenet-lejárat.
- Fejlesztési feladatok a terv mind a 11 státuszával, idővonallal, verziózott specifikációval.
- OpenAI-elemzés a LiteLLM-átjárón át: Claude Code-utasítás és elfogadási feltételek javaslata; mezőnként alkalmazható.
- **Hitelesített jóváhagyás:** friss TOTP-kód + a specifikáció hash-éhez kötött, HMAC-aláírt jóváhagyás;
  bármilyen módosítás érvényteleníti; a worker futás előtt újraellenőrzi. ChatGPT-szöveg, fájl vagy API-üzenet
  nem lehet jóváhagyás (automatizált teszt bizonyítja).
- Jóváhagyási szabályzat: kockázati szintek útvonal alapján, a `critical` szint (kockázatkezelés, kereskedés,
  biztonság, infra) soha nem automatizálható, tiltott fájlok, próbálkozási és havi keret.
- Végrehajtási sor és worker; Claude Code-végrehajtó elkülönített Docker-konténerben, saját git-ágon,
  utólagos szabálysértés-ellenőrzéssel és hálózat nélküli tesztfuttatással.
- Tesztjelentések, OpenAI-értelmezés, külön élesítési jóváhagyás, kiadáskezelés, hibajegyek,
  AI-költségkövetés havi kerettel, hash-láncolt auditnapló lánc-ellenőrzéssel, szolgáltatásfiókok.
- Magyar nyelvű, mobilon is használható webes felület a terv szerinti főmenüvel (a későbbi fázisok menüpontjai
  helyőrzővel). Képernyőképek: `docs/kepernyokepek/`.

**0–1. fázis tervei és eszközei:** infrastruktúra-felmérés és Proxmox-felmérő szkript, architektúra,
jogosultsági modell, biztonsági és mentési terv, LiteLLM/Claude Code integrációs terv, adatmodell és API,
költségbecslés, Docker Compose, VM-alapbeállító, mentési és visszaállítási szkriptek, telepítési útmutató, CI.

## 2. Tesztösszesítő

| Ellenőrzés | Eredmény |
|---|---|
| Backend pytest (SQLite) | **32/32 sikeres** |
| Backend pytest (PostgreSQL 16) | **32/32 sikeres** (előző futás: 31/31, azóta +1 teszt) |
| Alembic-migráció (SQLite, PostgreSQL) | sikeres |
| Ruff (lint) | hibamentes |
| Frontend typecheck / vitest / build | sikeres / **13/13** / sikeres |
| Böngészős végpontteszt (Playwright): belépés + MFA-beállítás → feladat → OpenAI-elemzés (szimulált) → jóváhagyás TOTP-vel → worker-futás (szimulált) → „Elkészült" | sikeres |
| `docker compose config` | érvényes |

**Nem tesztelt még** (a fejlesztői környezetben nincs Docker-démon, szerver és API-kulcs):
a konténerek tényleges felépítése és futása, a valódi LiteLLM/OpenAI-hívás, a valódi Claude Code-végrehajtó
(`TR_EXECUTOR_MODE=docker`), a mentés és a visszaállítási próba. Ezek a szerveres telepítéskor ellenőrizendők
(`06-telepitesi-utmutato.md` 11. pont).

## 3. Ismert korlátok, kockázatok

- A worker a Docker-socketen át indít konténereket (a TR2 VM-en root-egyenértékű jog) → ezért külön VM;
  javasolt külön runner VM vagy rootless Docker.
- Élesítéskor a merge még kézzel, GitHub PR-en át történik (a rendszer az aláírt döntést rögzíti).
- CPU/RAM/mentés-figyelés a felületen a monitorozó ügynök telepítése után.
- A TOTP-újrahasználás elleni védelem miatt ugyanazzal a kóddal nem lehet kétszer belépni vagy jóváhagyni –
  két művelet között meg kell várni a következő kódot (max. 30 mp). Ez szándékos.
- A kód jelenleg a `besttech` repó `tozsderobot2/` mappájában van; a terv szerint önálló repóba kell költöztetni.

## 4. Nyitott döntések (18. fejezet) – állapot

| # | Döntés | Állapot |
|---|---|---|
| 1–2 | Proxmox-kapacitás, TR2-erőforrások | felmérőszkript kész, **mérés szükséges** |
| 3–5 | Piaclista, adatforrások, PAPER-szimulátor | 3. fázis előtt |
| 6 | API-költségkeret | javaslat: OpenAI 20–50 USD/hó, Anthropic 50–150 USD/hó |
| 7 | Domain | szükséges a telepítéshez |
| 8 | Jóváhagyási határok | **javaslat kész és megvalósítva** (03-as dokumentum) – tulajdonosi jóváhagyásra vár |

## 5. Javasolt következő lépés

1. A Proxmox-felmérés lefuttatása, majd a TR2 VM létrehozása és telepítése a `06-telepitesi-utmutato.md`
   szerint (a szerveren futó Claude Code is végrehajthatja).
2. Önálló GitHub-repó létrehozása, a `tozsderobot2/` tartalmának áthelyezése, a fő ág védelme.
3. Éles próba: egy `low` kockázatú dokumentációs feladat szimulált, majd valódi Claude Code-végrehajtóval.
4. Ezután indulhat a 3. fázis (adatgyűjtés) – **már a Fejlesztési központból kiadott, jóváhagyott feladatokként.**
