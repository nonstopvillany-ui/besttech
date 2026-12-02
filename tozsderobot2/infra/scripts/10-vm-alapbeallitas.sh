#!/usr/bin/env bash
# 1. fázis – A TŐZSDEROBOT VM (Ubuntu Server 24.04) alapbeállítása. Futtatás rootként az ÚJ VM-en.
# Csak a TŐZSDEROBOT VM-et módosítja; a Proxmox-hoszthoz és a Mester ERP-hez nem nyúl.
set -euo pipefail
ADMIN_USER="${ADMIN_USER:-tr2admin}"
SSH_PUBKEY="${SSH_PUBKEY:?Add meg az SSH_PUBKEY változóban a nyilvános kulcsodat}"
ADMIN_CIDR="${ADMIN_CIDR:?Add meg, melyik hálózatból engedélyezett az SSH (pl. 192.168.1.0/24)}"

apt-get update && apt-get -y upgrade
apt-get install -y ca-certificates curl gnupg ufw fail2ban unattended-upgrades chrony git make restic

# Adminfelhasználó, csak kulcsos SSH
id "$ADMIN_USER" >/dev/null 2>&1 || adduser --disabled-password --gecos "" "$ADMIN_USER"
usermod -aG sudo "$ADMIN_USER"
install -d -m 700 -o "$ADMIN_USER" -g "$ADMIN_USER" "/home/$ADMIN_USER/.ssh"
echo "$SSH_PUBKEY" > "/home/$ADMIN_USER/.ssh/authorized_keys"
chown "$ADMIN_USER:$ADMIN_USER" "/home/$ADMIN_USER/.ssh/authorized_keys"; chmod 600 "/home/$ADMIN_USER/.ssh/authorized_keys"
cat > /etc/ssh/sshd_config.d/10-tr2.conf <<'CFG'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
X11Forwarding no
MaxAuthTries 3
CFG
systemctl reload ssh

# Tűzfal: SSH csak az admin hálózatból, web 80/443
ufw default deny incoming
ufw default allow outgoing
ufw allow from "$ADMIN_CIDR" to any port 22 proto tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

# Időszinkron (NTP) – az idősoros adatokhoz és a TOTP-hoz kötelező
systemctl enable --now chrony

# Automatikus biztonsági frissítések
dpkg-reconfigure -f noninteractive unattended-upgrades

# Docker Engine + Compose plugin (hivatalos tároló)
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  > /etc/apt/sources.list.d/docker.list
apt-get update && apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
cat > /etc/docker/daemon.json <<'CFG'
{ "log-driver": "json-file", "log-opts": { "max-size": "20m", "max-file": "5" }, "live-restore": true }
CFG
systemctl restart docker
# FIGYELEM: a docker csoport tagsága root-egyenértékű – csak az adminfelhasználó kapja meg.
usermod -aG docker "$ADMIN_USER"

install -d -o 1000 -g 1000 /var/lib/tozsderobot2/workspaces
echo "Kész. Jelentkezz be: ssh $ADMIN_USER@<VM-IP>, majd folytasd a docs/06-telepitesi-utmutato.md szerint."
