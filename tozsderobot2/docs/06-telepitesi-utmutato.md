# 06 – Telepítési és helyreállítási útmutató

> Ezt az útmutatót a TR2 VM-en futó Claude Code (vagy a tulajdonos) lépésenként végrehajthatja.
> **Csak a TR2 VM-et módosítsa.** A Proxmox-hoszton csak a felmérőszkript és a VM létrehozása történik,
> a Mester ERP-hez és a régi TŐZSDEROBOT-hoz nem nyúlunk.

## 0. Előfeltételek (tulajdonosi döntések)

- [ ] Proxmox-felmérés lefutott (`infra/scripts/00-proxmox-felmeres.sh`), erőforrások jóváhagyva.
- [ ] Domain (18/7.) és DNS A-rekord a szerver nyilvános IP-jére – vagy VPN-es elérés.
- [ ] Önálló GitHub-repó a TR2-nek (a `tozsderobot2/` mappa tartalma a gyökerébe).
- [ ] OpenAI API-kulcs + havi keret (18/6.); Anthropic API-kulcs, ha a valódi Claude Code-végrehajtó kell.
- [ ] Külső mentési célhely (NAS / Proxmox Backup Server / titkosított felhőtár).

## 1. VM létrehozása a Proxmoxon (kézzel, a webes felületen)

Ubuntu Server 24.04 ISO, 4 vCPU (`cpulimit 4`, `cpuunits 512`), 12 GB RAM ballooning nélkül,
100 GB virtio-scsi SSD (discard, iothread), külön bridge/VLAN, QEMU guest agent, „Start at boot".
Lemez-I/O korlát a 01-es dokumentum szerint.

## 2. VM alapbeállítás

```bash
sudo SSH_PUBKEY="ssh-ed25519 AAAA... tulaj" ADMIN_CIDR="192.168.1.0/24" bash infra/scripts/10-vm-alapbeallitas.sh
```
(SSH-kulcs, jelszavas belépés tiltása, ufw, fail2ban, NTP, automatikus frissítések, Docker.)

## 3. Kód letöltése

```bash
sudo mkdir -p /opt/tozsderobot2 && sudo chown tr2admin: /opt/tozsderobot2
git clone git@github.com:SAJAT/tozsderobot2.git /opt/tozsderobot2
cd /opt/tozsderobot2
```

## 4. Konfiguráció

```bash
cp .env.example .env && chmod 600 .env
docker compose run --rm --no-deps api python -m app.cli gen-keys   # a kimenetet másold a .env-be
```
Töltsd ki: `TR_DOMAIN`, `ACME_EMAIL`, `POSTGRES_PASSWORD` (erős, véletlen), `LITELLM_MASTER_KEY`,
`OPENAI_API_KEY`, `DOCKER_GID` (`getent group docker | cut -d: -f3`).
Kezdetben: `TR_EXECUTOR_MODE=fake`.

Deploy key a workernek (csak ehhez a repóhoz, írási joggal, ha push kell):
```bash
mkdir -p infra/secrets && ssh-keygen -t ed25519 -N "" -f infra/secrets/deploy_key -C tr2-worker
ssh-keyscan github.com > infra/secrets/known_hosts
sudo chown -R 1000:1000 infra/secrets && chmod 600 infra/secrets/deploy_key
```
A `deploy_key.pub` tartalmát add hozzá a GitHub-repó Settings → Deploy keys részéhez.

## 5. Indítás

```bash
docker compose up -d --build
docker compose ps                 # minden szolgáltatás "healthy"/"running"; a migrate "exited (0)"
curl -s https://$TR_DOMAIN/api/health
```

## 6. Tulajdonosi fiók és LiteLLM-kulcsok

```bash
docker compose run --rm api python -m app.cli create-owner tulaj
```
Első bejelentkezéskor a felület kötelezően kéri az MFA beállítását (QR-kód hitelesítő alkalmazáshoz,
pl. Google Authenticator, Microsoft Authenticator, 1Password).

LiteLLM virtuális kulcsok létrehozása (05-ös dokumentum 1. pont), majd a `.env`-be:
`TR_LITELLM_BACKEND_KEY`, `TR_LITELLM_AGENT_KEY`; ezután `docker compose up -d`.

## 7. Valódi Claude Code-végrehajtó bekapcsolása (amikor a tulajdonos jóváhagyja)

```bash
make runner-image                       # vagy: docker build -t tozsderobot2/claude-runner:latest infra/claude-runner
```
`.env`: `TR_EXECUTOR_MODE=docker`, `TR_REPO_URL=git@github.com:SAJAT/tozsderobot2.git`,
`ANTHROPIC_API_KEY=...`; opcionálisan `TR_PUSH_BRANCHES=true`. Ezután `docker compose up -d worker`.
GitHubon kapcsold be a fő ág védelmét (PR + sikeres CI kötelező).
Első próba: egy `low` kockázatú, `docs/**` útvonalra korlátozott feladat.

## 8. Mentés beállítása

```bash
sudo install -d -m 700 /etc/tozsderobot2
echo 'RESTIC_REPOSITORY=sftp:backup@nas:/tr2' | sudo tee /etc/tozsderobot2/backup.env
echo 'RESTIC_PASSWORD_FILE=/etc/tozsderobot2/restic.pass' | sudo tee -a /etc/tozsderobot2/backup.env
sudo sh -c 'openssl rand -base64 32 > /etc/tozsderobot2/restic.pass && chmod 600 /etc/tozsderobot2/*'
sudo sh -c 'set -a; . /etc/tozsderobot2/backup.env; restic init'
echo '30 2 * * * root set -a; . /etc/tozsderobot2/backup.env; /opt/tozsderobot2/infra/scripts/20-mentes.sh >> /var/log/tr2-backup.log 2>&1' | sudo tee /etc/cron.d/tr2-backup
```
A restic jelszót tárold jelszókezelőben **és** nyomtatva is. Ezután azonnal futtass egy visszaállítási próbát:
```bash
sudo sh -c 'set -a; . /etc/tozsderobot2/backup.env; /opt/tozsderobot2/infra/scripts/30-visszaallitasi-proba.sh'
```

## 9. Frissítés

```bash
cd /opt/tozsderobot2 && git pull && docker compose up -d --build   # a migrate szolgáltatás automatikusan fut
```

## 10. Helyreállítás (új VM-re)

1. 1–3. lépés az új VM-en; a `.env`-et és a `infra/secrets/`-et a mentésből/jelszókezelőből állítsd vissza.
2. `docker compose up -d db` majd a dump visszatöltése:
   `docker compose exec -T db pg_restore -U tr2 -d tr2 --clean < tr2-YYYY-MM-DD.dump` (ugyanígy a `litellm`).
3. `docker compose up -d`, majd `docker compose run --rm api python -m app.cli verify-audit`.

## 11. Ellenőrzőlista az első éles indítás után

- [ ] HTTPS érvényes tanúsítvánnyal; `http://` átirányít.
- [ ] Bejelentkezés + MFA működik; 5 rossz jelszó után zárolás.
- [ ] Teszt-feladat: létrehozás → OpenAI-elemzés → jóváhagyás TOTP-vel → (fake) futás → Elkészült.
- [ ] AI-költségek oldalon megjelenik a hívás.
- [ ] Auditlánc ellenőrzése: rendben.
- [ ] Mentés lefutott és a visszaállítási próba sikeres.
- [ ] A Mester ERP terhelése/válaszideje változatlan (összevetés a felmérés előtti értékekkel).
