# 01 – Infrastruktúra-felmérés (0. fázis)

**Állapot:** a felmérés eszköze kész, **a mérés még nem történt meg** (a fizikai szerverhez nincs hozzáférés
ebből a fejlesztési környezetből). A 18/1–2. nyitott döntés a mérés után zárható le.

## 1. Felmérés menete

1. A Proxmox-hoszton rootként futtasd (csak olvas, semmit nem módosít):
   ```bash
   bash infra/scripts/00-proxmox-felmeres.sh > felmeres-$(date +%F).txt
   ```
2. A kimenetet töltsd fel a Fejlesztési központba hibajegyként vagy add át a következő fejlesztési
   munkamenetnek; abból készül a végleges erőforrásterv.
3. BIOS-ban (helyszínen) ellenőrizendő: VT-x/AMD-V és VT-d/IOMMU bekapcsolva, energiagazdálkodás
   „performance" vagy kiegyensúlyozott, firmware-frissítések, lemezvezérlő módja (HBA/AHCI ZFS esetén).

## 2. Mit kell eldönteni a mérés alapján

| Kérdés | Mérendő | Döntési szabály |
|---|---|---|
| Hány vCPU adható a TR2 VM-nek? | fizikai magok/szálak, a Mester ERP és más VM-ek lefoglalt magjai, CPU-nyomás (PSI) | A Mester ERP csúcsigénye + 25% tartalék mindig maradjon szabadon. |
| Mennyi RAM adható? | összes RAM, ZFS ARC mérete, más VM-ek foglalása | Ballooning nélkül, fix 12 GB induló érték; a hoszton min. 4 GB + ARC szabadon. |
| Tárhely | szabad hely, SSD/NVMe, SMART-állapot, ZFS/LVM | 100 GB SSD-n; a mentések NEM ugyanarra a fizikai lemezre. |
| Hálózat | bridge-ek, VLAN-képesség | Külön bridge vagy VLAN a TR2-nek; a Mester ERP hálózata ne legyen elérhető. |
| Áramellátás | van-e szünetmentes | UPS + NUT-alapú szabályos leállítás javasolt. |

## 3. A Mester ERP védelme (kötelező beállítások a TR2 VM-en)

- **CPU:** `cores` = a jóváhagyott érték, `cpulimit` = a magok száma (pl. 4), `cpuunits` = 512
  (a Mester ERP VM-é maradjon magasabb, pl. 2048) → versengéskor az ERP élvez elsőbbséget.
- **RAM:** fix memória, ballooning kikapcsolva, hogy a TR2 ne szorítsa ki az ERP-t.
- **Lemez I/O:** `mbps_rd/mbps_wr` és `iops` korlát a TR2 lemezén (pl. 200 MB/s, 2000 IOPS induló érték).
- **Konténerszint:** a `docker-compose.yml` minden szolgáltatásra `mem_limit`/`cpus` korlátot ad,
  a Claude Code-futások 2 CPU / 4 GB / 512 PID korláttal futnak.
- **Később (4. fázis):** a modelltanítás külön, alacsony prioritású sorban, éjszakai időablakban fut.

## 4. A régi TŐZSDEROBOT archiválása

A régi rendszerhez **ez a projekt nem nyúl automatikusan.** Javasolt kézi lépések (tulajdonosi jóváhagyással):
1. A régi kódtár archiválása GitHubon (Settings → Archive), illetve tömörített másolat a mentési tárba.
2. Az adatbázis teljes dumpja (`pg_dump -Fc` vagy a használt DB-nek megfelelő eszköz), titkosítva, külső helyre.
3. A futó szolgáltatások listája és konfigurációja (cron, systemd, .env – a titkok külön, védetten).
4. A régi VPS csak az új rendszer sikeres átállása után szüntethető meg.

## 5. Tervezett TR2 VM (pontosítandó a mérés után)

| Paraméter | Érték |
|---|---|
| OS | Ubuntu Server 24.04 LTS |
| vCPU | 4 (induló), max. 6 |
| RAM | 12 GB fix |
| Lemez | 100 GB SSD (virtio-scsi, discard, iothread) |
| Hálózat | külön bridge/VLAN, Proxmox-tűzfal: be csak 80/443 + SSH az admin hálózatból |
| Mentés | Proxmox vzdump (VM-szint) + restic (alkalmazásszint) külső célhelyre |
