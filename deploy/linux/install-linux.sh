#!/bin/bash
# Installs the LogiVision Training Studio class server on a Linux server (systemd), without Docker.
# Run from the unpacked release folder (LogiVisionClassServer-linux-x64.tar.gz):
#
#   sudo ./install-linux.sh --sql "Server=sqlhost;Database=LogiVisionClass;User Id=logivision;Password=...;TrustServerCertificate=True" \
#                           [--port 7400] [--admin admin] [--admin-name "Administrator"]
#
# The admin password is asked for, or passed as:  sudo env LV_ADMIN_PASSWORD=... ./install-linux.sh ...
# An existing admin is never changed.
# Run again with a new release to update: settings and accounts are kept.
#   sudo ./install-linux.sh --uninstall      removes the program and service (the database and settings stay)
set -euo pipefail

APP_DIR=/opt/logivision
DATA_DIR=/var/lib/logivision
SERVICE=logivision-class
RUN_USER=logivision
BIN=LogiVisionClassServer

SQL=""; PORT=7400; ADMIN=""; ADMIN_NAME="Administrator"; UNINSTALL=0
while [ $# -gt 0 ]; do
  case "$1" in
    --sql) SQL="$2"; shift 2 ;;
    --port) PORT="$2"; shift 2 ;;
    --admin) ADMIN="$2"; shift 2 ;;
    --admin-name) ADMIN_NAME="$2"; shift 2 ;;
    --uninstall) UNINSTALL=1; shift ;;
    -h|--help) sed -n '2,11p' "$0"; exit 0 ;;
    *) echo "Unknown option: $1" >&2; exit 2 ;;
  esac
done

[ "$(id -u)" -eq 0 ] || { echo "Run with sudo." >&2; exit 1; }
command -v systemctl >/dev/null || { echo "This script needs systemd. Use Docker instead (deploy/docker)." >&2; exit 1; }

if [ "$UNINSTALL" -eq 1 ]; then
  systemctl disable --now "$SERVICE" 2>/dev/null || true
  rm -f "/etc/systemd/system/$SERVICE.service"; systemctl daemon-reload
  rm -rf "$APP_DIR"
  echo "Removed. Settings in $DATA_DIR and the SQL Server database were left in place."
  exit 0
fi

HERE="$(cd "$(dirname "$0")" && pwd)"
[ -f "$HERE/$BIN" ] || { echo "$BIN not found next to this script. Unpack the release tarball and run it from there." >&2; exit 1; }

# First install needs the connection string; an update reuses the saved settings.
if [ -z "$SQL" ] && [ ! -f "$DATA_DIR/class-server.config" ]; then
  echo "First install: --sql \"connection string\" is required." >&2; exit 2
fi

id "$RUN_USER" >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin "$RUN_USER"
mkdir -p "$APP_DIR" "$DATA_DIR"
systemctl stop "$SERVICE" 2>/dev/null || true
install -m 755 "$HERE/$BIN" "$APP_DIR/$BIN"
chown -R "$RUN_USER:$RUN_USER" "$DATA_DIR"; chmod 750 "$DATA_DIR"

if [ -n "$SQL" ]; then
  ARGS=(--setup --sql "$SQL" --port "$PORT")
  if [ -n "$ADMIN" ]; then
    if [ -z "${LV_ADMIN_PASSWORD:-}" ]; then
      [ -t 0 ] || { echo "No terminal to ask for the admin password. Run:  sudo env LV_ADMIN_PASSWORD='...' $0 ..." >&2; exit 2; }
      read -r -s -p "Password for admin '$ADMIN' (8+ characters): " LV_ADMIN_PASSWORD; echo
    fi
    export LV_ADMIN_PASSWORD
    ARGS+=(--admin "$ADMIN" --admin-if-missing --admin-name "$ADMIN_NAME")
  fi
  runuser -u "$RUN_USER" -- env LV_DATA_DIR="$DATA_DIR" LV_ADMIN_PASSWORD="${LV_ADMIN_PASSWORD:-}" "$APP_DIR/$BIN" "${ARGS[@]}"
  chmod 600 "$DATA_DIR/class-server.config"   # holds the database password
fi

cat > "/etc/systemd/system/$SERVICE.service" <<EOF
[Unit]
Description=LogiVision Training Studio class server
After=network-online.target mssql-server.service
Wants=network-online.target

[Service]
User=$RUN_USER
Environment=LV_DATA_DIR=$DATA_DIR
ExecStart=$APP_DIR/$BIN --run
Restart=on-failure
RestartSec=15

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --now "$SERVICE"

sleep 2
if systemctl is-active --quiet "$SERVICE"; then
  echo "Installed and running. Open http://$(hostname):$PORT from a PC on the company network."
  command -v ufw >/dev/null && ufw status 2>/dev/null | grep -q "Status: active" && echo "Firewall: allow the port with  sudo ufw allow $PORT/tcp" || true
else
  echo "The service did not start. See: journalctl -u $SERVICE -n 50   and   $DATA_DIR/class-server.log" >&2; exit 1
fi
