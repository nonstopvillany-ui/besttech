#!/usr/bin/env bash
# 0. fázis – Proxmox-hoszt kapacitásfelmérés. CSAK OLVAS, semmit nem módosít.
# Futtatás a Proxmox-hoszton rootként:  bash 00-proxmox-felmeres.sh > felmeres-$(date +%F).txt
set -u
sec() { printf '\n===== %s =====\n' "$1"; }
sec "Dátum / hoszt";      date -Is; hostname; pveversion 2>/dev/null || echo "pveversion nem elérhető"
sec "CPU";                lscpu | grep -E 'Model name|^CPU\(s\)|Thread|Core|Socket|Virtualization|NUMA node\(s\)'
sec "Memória";            free -h
sec "Terhelés";           uptime; cat /proc/pressure/cpu /proc/pressure/memory 2>/dev/null
sec "Lemezek";            lsblk -o NAME,SIZE,TYPE,ROTA,MODEL,MOUNTPOINT
sec "Fájlrendszerek";     df -hT -x tmpfs -x devtmpfs
sec "ZFS";                zpool list 2>/dev/null && zpool status -x 2>/dev/null || echo "nincs ZFS"
sec "LVM";                vgs 2>/dev/null; lvs 2>/dev/null | head -50
sec "Proxmox tárolók";    pvesm status 2>/dev/null
sec "SMART (összefoglaló)"
for d in $(lsblk -dno NAME,TYPE | awk '$2=="disk"{print $1}'); do
  echo "--- /dev/$d"; smartctl -H "/dev/$d" 2>/dev/null | grep -iE 'result|status' || echo "smartctl nem elérhető"
done
sec "Virtuális gépek";    qm list 2>/dev/null
sec "LXC konténerek";     pct list 2>/dev/null
sec "VM-erőforrások (lefoglalt)"
for id in $(qm list 2>/dev/null | awk 'NR>1{print $1}'); do
  echo "--- VM $id"; qm config "$id" | grep -E '^(name|cores|sockets|memory|balloon|cpulimit|cpuunits|scsi|virtio|sata|net)'
done
sec "Hálózat";            ip -br addr; cat /etc/network/interfaces 2>/dev/null | grep -vE '^\s*#'
sec "Tűzfal";             pve-firewall status 2>/dev/null
sec "Mentési feladatok";  cat /etc/pve/jobs.cfg 2>/dev/null || cat /etc/pve/vzdump.cron 2>/dev/null
sec "Időszinkron";        timedatectl 2>/dev/null | grep -E 'synchronized|NTP'
sec "Kész – az eredményt add át a tervezésnek (docs/01-infrastruktura-felmeres.md)."
