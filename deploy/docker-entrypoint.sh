#!/bin/sh
# Container start: prepare the database (waits for SQL Server), create the admin once, then run the class server.
#   LV_SQL             SQL Server connection string (required), e.g.
#                      Server=db;Database=LogiVisionClass;User Id=sa;Password=...;TrustServerCertificate=True
#   LV_PORT            port inside the container (default 7400)
#   LV_ADMIN_USER      admin username to create on first start (optional)
#   LV_ADMIN_PASSWORD  its password (optional; an existing admin is never changed)
#   LV_ADMIN_NAME      its display name (optional)
set -eu
: "${LV_SQL:?Set LV_SQL to the SQL Server connection string}"
PORT="${LV_PORT:-7400}"
APP="dotnet /app/LogiVisionClassServer.dll"

set -- --setup --sql "$LV_SQL" --port "$PORT"
if [ -n "${LV_ADMIN_USER:-}" ] && [ -n "${LV_ADMIN_PASSWORD:-}" ]; then
  set -- "$@" --admin "$LV_ADMIN_USER" --admin-if-missing
  if [ -n "${LV_ADMIN_NAME:-}" ]; then set -- "$@" --admin-name "$LV_ADMIN_NAME"; fi
fi

tries=0
until $APP "$@"; do
  tries=$((tries + 1))
  if [ "$tries" -ge 40 ]; then echo "SQL Server could not be reached. Check LV_SQL and the database container." >&2; exit 1; fi
  echo "Waiting for SQL Server ($tries)..."
  sleep 5
done

exec $APP --run
