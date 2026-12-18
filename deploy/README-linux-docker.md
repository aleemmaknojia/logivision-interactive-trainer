# Running the class server on Linux or in Docker

For the IT team. LogiVision Training Studio is an internal training tool. One server runs the web app and the
class accounts (sign-in, live progress) on **port 7400**. Trainers and trainees open `http://<server-name>:7400`
in a browser on the company network; nothing needs installing on their PCs. Accounts and progress are stored
in Microsoft SQL Server.

There are three ways to host it. Pick one:

| Option | Use when | What you need |
|---|---|---|
| **Windows** | A Windows server or PC | `LogiVisionServerSetup.exe` from the Releases page (it installs SQL Server Express too) |
| **Docker** (below) | A Linux server with Docker | Docker Engine with the compose plugin, ~2 GB RAM for SQL Server |
| **Linux, no Docker** (below) | A Linux server with systemd and a SQL Server you already run | The `LogiVisionClassServer-linux-x64.tar.gz` release file |

Keep it on the internal network. The server speaks plain HTTP; do not expose port 7400 to the internet.
If you need HTTPS, put it behind your usual reverse proxy (nginx, IIS, Traefik).

## Docker (Linux server)

The compose file runs two containers: the class server and SQL Server 2022 Express.

1. Get the files: clone the repository, or download **Source code (zip)** from the Releases page and unpack it.
2. Create the settings file next to `docker-compose.yml`:
   ```sh
   cp deploy/.env.example .env
   nano .env
   ```
   - `MSSQL_ACCEPT_EULA=Y` once you have read the SQL Server licence.
   - `SA_PASSWORD`: a strong password (upper and lower case, a number and a symbol).
   - `LV_ADMIN_USER` / `LV_ADMIN_PASSWORD`: the first admin account. It is created on the first start only.
3. Start it:
   ```sh
   docker compose up -d --build
   docker compose ps          # both should become "healthy" within a minute or two
   ```
4. Open `http://<server-name>:7400` from a PC, sign in as the admin, and add the trainers.
   If the page does not open, allow the port in the firewall (for example `sudo ufw allow 7400/tcp`).

Everyday commands:

```sh
docker compose logs -f app             # server messages
docker compose restart app             # restart the class server
git pull && docker compose up -d --build   # update to a new version (accounts and progress are kept)
docker compose down                    # stop (data stays in the "sqldata" and "appdata" volumes)
```

Backups: the accounts and progress are in the `LogiVisionClass` database inside the `sqldata` volume. Back up
the volume, or run a SQL backup, for example:

```sh
docker compose exec db /opt/mssql-tools18/bin/sqlcmd -C -S localhost -U sa -P "$SA_PASSWORD" \
  -Q "BACKUP DATABASE LogiVisionClass TO DISK='/var/opt/mssql/LogiVisionClass.bak'"
```

Forgot the admin password? Stop the app, set a new `LV_ADMIN_PASSWORD`, and run once:

```sh
docker compose run --rm app sh -c 'dotnet /app/LogiVisionClassServer.dll --setup --sql "$LV_SQL" --admin "$LV_ADMIN_USER"'
```

(`--setup` without `--admin-if-missing` resets that admin's password to `LV_ADMIN_PASSWORD`.)

## Linux without Docker (systemd)

Use this when the company already runs SQL Server (on Windows or Linux) and you want a small service.

1. On the SQL Server, create a login for the trainer, for example `logivision`, that may create a database
   (`dbcreator`), or create an empty `LogiVisionClass` database owned by that login.
2. On the Linux server (x64, glibc: Ubuntu 20.04+, Debian 11+, RHEL 8+), download
   `LogiVisionClassServer-linux-x64.tar.gz` from the Releases page, then:
   ```sh
   tar xzf LogiVisionClassServer-linux-x64.tar.gz
   cd LogiVisionClassServer-linux-x64
   sudo ./install-linux.sh --admin admin \
     --sql "Server=sqlhost;Database=LogiVisionClass;User Id=logivision;Password=...;TrustServerCertificate=True"
   ```
   It asks for the admin password, creates the tables, and starts the `logivision-class` service on port 7400.
   No .NET install is needed: the program is self-contained.
3. Open `http://<server-name>:7400` and sign in as the admin.

Everyday commands:

```sh
systemctl status logivision-class
journalctl -u logivision-class -f          # server messages (also in /var/lib/logivision/class-server.log)
sudo ./install-linux.sh                     # from a newer release folder: update, keeps settings and accounts
sudo ./install-linux.sh --uninstall         # remove the program and service (database and settings stay)
```

Settings, including the database connection string, are in `/var/lib/logivision/class-server.config`
(readable by the service account only).

## Building it yourself

Needs the .NET 8 SDK (or just Docker):

```sh
dotnet publish LogiVisionClassServer.csproj -c Release -r linux-x64 -o out
LV_SMOKE_SQL="Server=sqlhost;User Id=sa;Password=...;TrustServerCertificate=True" out/LogiVisionClassServer --smoke-test
```

The smoke test serves the page and runs a full class test (admin, trainer, student, saved progress) in a
temporary database, then deletes it. The web page itself (`app.html`) is built from `src/` with `build.ps1 -HtmlOnly`
on Windows and is committed, so Linux builds use it as it is.
