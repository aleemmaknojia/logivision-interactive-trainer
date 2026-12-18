# Running the class server in Docker

For the IT team. LogiVision Training Studio is an internal training tool. One server runs the web app and the
class accounts (sign-in, live progress) on **port 7400**. Trainers and trainees open `http://<server-name>:7400`
in a browser on the company network; nothing is installed on their PCs.

This folder runs it as **two containers**: the class server and SQL Server 2022 Express. It works on any host
that runs Linux containers (a Linux server with Docker Engine, or Docker Desktop on Windows or macOS).
To install it directly on a Linux server without Docker, see [../linux/README.md](../linux/README.md).

Keep it on the internal network. The server speaks plain HTTP; do not expose port 7400 to the internet. For HTTPS,
put it behind your usual reverse proxy.

## What you need

- Docker Engine 20.10+ with the compose plugin (`docker compose version`).
- About 2 GB of RAM for SQL Server.
- `LogiVisionClassServer-docker.tar.gz` from the repository's **Releases** page (`tar xzf` it), or a clone of
  the repository.

## Install

All commands run in this folder, `deploy/docker`:

1. Create the settings file:
   ```sh
   cd deploy/docker
   cp .env.example .env
   nano .env
   ```
   - `MSSQL_ACCEPT_EULA=Y` once you have read the SQL Server licence.
   - `SA_PASSWORD`: a strong password (upper and lower case, a number and a symbol).
   - `LV_ADMIN_USER` / `LV_ADMIN_PASSWORD`: the first admin account. It is created on the first start only; an
     existing admin is never changed.
   - `LV_HTTP_PORT`: the port PCs use (default 7400).
2. Build and start:
   ```sh
   docker compose up -d --build
   docker compose ps          # both containers should be "healthy" within a minute or two
   ```
3. Allow the port in the host firewall if one is on (for example `sudo ufw allow 7400/tcp`).
4. Open `http://<server-name>:7400` from a PC, sign in as the admin, and add the trainers.

## Everyday commands

```sh
docker compose logs -f app             # server messages
docker compose restart app             # restart the class server
docker compose down                    # stop (data stays in the "sqldata" and "appdata" volumes)
```

**Update:** unpack the newer Docker package over this one (keep `.env`), or `git pull`,
then `docker compose up -d --build`. Accounts and progress are kept.

**Backups:** accounts and progress are in the `LogiVisionClass` database in the `sqldata` volume:

```sh
docker compose exec db sh -c '/opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P "$MSSQL_SA_PASSWORD" \
  -Q "BACKUP DATABASE LogiVisionClass TO DISK=N'"'"'/var/opt/mssql/LogiVisionClass.bak'"'"'"'
docker compose cp db:/var/opt/mssql/LogiVisionClass.bak .
```

**Forgot the admin password:** set a new `LV_ADMIN_PASSWORD` in `.env`, then run once:

```sh
docker compose run --rm app sh -c 'dotnet /app/LogiVisionClassServer.dll --setup --sql "$LV_SQL" --admin "$LV_ADMIN_USER"'
```

**Use the company SQL Server instead of the db container:** remove the `db` service and the `depends_on` block
from `docker-compose.yml`, and set `LV_SQL` on the `app` service to your connection string, for example
`Server=sqlhost;Database=LogiVisionClass;User Id=logivision;Password=...;TrustServerCertificate=True`.

## Files in this folder

| File | What |
|---|---|
| `docker-compose.yml` | The two containers, ports and volumes |
| `.env.example` | Settings to copy to `.env` (never commit `.env`) |
| `Dockerfile` | Builds the class server image from the source (build context: the repository root) |
| `docker-entrypoint.sh` | On start: waits for SQL Server, prepares the database, creates the admin once, runs the server |

To build only the image: `docker build -t logivision-class -f deploy/docker/Dockerfile .` from the repository root.
