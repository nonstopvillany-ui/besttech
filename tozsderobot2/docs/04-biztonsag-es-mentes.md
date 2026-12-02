# 04 – Biztonsági és mentési terv

## 1. Hálózati szegmentáció

| Réteg | Szabály |
|---|---|
| Proxmox | A TR2 VM külön bridge-en/VLAN-on; a Mester ERP és a Proxmox-kezelőfelület (8006) a TR2 VM-ről nem érhető el (Proxmox-tűzfal). |
| VM (ufw) | Be: 80/443 bárhonnan, 22 csak az admin hálózatból. Ki: engedélyezett. |
| Docker | `internal` (DB, Redis) és `web` hálózat internet nélkül; `tr2_agent_net` (Claude Code-konténerek) internet nélkül, csak a LiteLLM érhető el; `egress` csak a LiteLLM-nek, a workernek (GitHub) és a Caddy-nek. |
| Tesztfuttatás | `--network none` |

Távoli elérés: HTTPS (Caddy, Let's Encrypt). Ha a felületet nem akarod nyilvánosan kitenni, javasolt
WireGuard/Tailscale VPN mögé tenni, és a 80/443-at csak onnan engedni.

## 2. A Claude Code-futások elkülönítése

- Job-onként friss klón külön könyvtárban, saját `ai/task-…-jobN` ágon; a futás végén a munkaterület törlődik.
- Konténer: nem root (1000), `--cap-drop ALL`, `no-new-privileges`, 2 CPU / 4 GB / 512 PID, időkorlát.
- A `.git` csak olvasható → az ügynök nem írhat hookot és konfigurációt; commitolni/pusholni csak a worker
  tud, a szabályzat-ellenőrzés után, letiltott hookokkal.
- Engedélyezett eszközök: fájlolvasás/-írás, tesztfuttatás; tiltva: `git push`, `curl`, `wget`, `ssh`, web.
- Az ügynök Anthropic-hozzáférése LiteLLM virtuális kulccsal, saját költségkerettel.
- Push csak munkaágra, deploy key-jel, amely **csak ehhez a repóhoz** ad írási jogot. A fő ág GitHubon
  védett (branch protection: PR + sikeres CI kötelező).

**Ismert kockázat:** a worker a Docker-socketen keresztül indít konténereket, ez a TR2 VM-en root-egyenértékű
jog. Ezért fut a TR2 külön VM-en, a Mester ERP-től elválasztva. **Javasolt következő lépés (7. fázis vagy
előbb):** külön „runner" VM vagy rootless Docker / gVisor futtatókörnyezet a Claude Code-konténereknek.

## 3. Titokkezelés

- Minden titok a VM-en lévő `.env` fájlban (600-as jog, csak az adminfelhasználó olvassa), a gitből kizárva.
- A TOTP-titkok az adatbázisban Fernet-titkosítással; a kulcs (`TR_FERNET_KEY`) csak a `.env`-ben.
- Éles indításkor a backend megtagadja a futást gyenge/hiányzó kulcsokkal, HTTP-sütivel vagy SQLite-tal.
- API-kulcsok: OpenAI/Anthropic kulcs csak a LiteLLM-ben; a backend és az ügynök külön LiteLLM
  virtuális kulcsot kap, külön kerettel – így bármelyik visszavonható a többi érintése nélkül.
- Következő lépés: a `.env` helyett Docker secrets vagy SOPS/age-titkosított konfiguráció.

## 4. Auditálhatóság

Minden fontos esemény (bejelentkezés, sikertelen kísérlet, feladat-létrehozás/-módosítás, elemzés,
jóváhagyás és elutasítása, futás, szabálysértés, élesítés, szabályzat- és tokenkezelés) a hash-láncolt
`audit_log` táblába kerül. A lánc ellenőrzése: felületen „Lánc ellenőrzése", parancssorban
`python -m app.cli verify-audit`. Javasolt: az utolsó hash-t naponta a mentéssel együtt külső helyre is menteni.

## 5. Mentési terv

| Elem | Módszer | Gyakoriság | Megőrzés |
|---|---|---|---|
| PostgreSQL (`tr2`, `litellm`) | `pg_dump -Fc` → restic, titkosítva, külső tárba | naponta 02:30 | 14 napi, 8 heti, 12 havi |
| Konfiguráció (`docker-compose.yml`, `.env`, LiteLLM config) | restic | naponta | ua. |
| Teljes VM | Proxmox vzdump, külső tárolóra (NAS / Proxmox Backup Server) | hetente | 4 hét |
| Modellállományok (4. fázistól) | restic, verziózott könyvtár | tanítás után | összes jóváhagyott verzió |
| Helyreállítási információk (restic jelszó, kulcsok) | jelszókezelő + nyomtatott példány széfben | változáskor | – |

- Célhely: a fizikai szervertől **elkülönített** helyen (pl. NAS másik épületben, vagy titkosított felhőtár).
- Szkriptek: `infra/scripts/20-mentes.sh` (napi), `infra/scripts/30-visszaallitasi-proba.sh` (havonta).
- **A mentés csak akkor számít sikeresnek, ha a visszaállítási próba is sikeres** – az eredményt a
  Fejlesztési központ hibajegyei/jelentései között rögzíteni kell.
- Helyreállítási cél (javaslat): RPO ≤ 24 óra, RTO ≤ 4 óra.

## 6. Monitorozás és riasztás (1. fázis, telepítéskor)

Javasolt minimális készlet: Uptime Kuma (HTTPS-elérhetőség, `/api/health`), node-exporter/cAdvisor
(CPU, RAM, lemez), riasztás e-mailben/mobilon. A Rendszerfelügyelet menüpont CPU/RAM-adatai a monitorozó
ügynök telepítése után kapcsolhatók be (`monitoring` szolgáltatásfiók).
