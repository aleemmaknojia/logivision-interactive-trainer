# Running the class server on Linux (systemd, no Docker)

For the IT team. LogiVision Training Studio is an internal training tool. One server runs the web app and the
class accounts (sign-in, live progress) on **port 7400**. Trainers and trainees open `http://<server-name>:7400`
in a browser on the company network; nothing is installed on their PCs.

This guide installs the class server as a **systemd service** on a Linux server, using a SQL Server you already
run (on Windows or Linux). To run everything in containers instead, see [../docker/README.md](../docker/README.md).

Keep it on the internal network. The server speaks plain HTTP; do not expose port 7400 to the internet. For HTTPS,
put it behind your usual reverse proxy (nginx, Apache, Traefik).

## What you need

- A Linux server, x64, with systemd: Ubuntu 20.04+, Debian 11+, RHEL / Rocky / Alma 8+. No .NET install is
  needed; the program is self-contained.
- Microsoft SQL Server 2017 or later that the server can reach: an existing company SQL Server, or
  [SQL Server for Linux](https://learn.microsoft.com/sql/linux/sql-server-linux-setup) on the same machine.
- `LogiVisionClassServer-linux-x64.tar.gz` from the repository's **Releases** page.

## Install

1. On the SQL Server, create a login for the trainer, for example `logivision`, that may create a database
   (`dbcreator`), or create an empty `LogiVisionClass` database owned by that login.
2. On the Linux server:
   ```sh
   tar xzf LogiVisionClassServer-linux-x64.tar.gz
   cd LogiVisionClassServer-linux-x64
   sudo ./install-linux.sh --admin admin \
     --sql "Server=sqlhost;Database=LogiVisionClass;User Id=logivision;Password=...;TrustServerCertificate=True"
   ```
   It asks for the admin password, creates the tables, and starts the `logivision-class` service.
   Options: `--port 7400` (default), `--admin-name "Administrator"`. For scripted installs, set the
   password with `sudo env LV_ADMIN_PASSWORD='...' ./install-linux.sh ...` instead of typing it.
3. Allow the port in the firewall if one is on, for example `sudo ufw allow 7400/tcp` or
   `sudo firewall-cmd --add-port=7400/tcp --permanent && sudo firewall-cmd --reload`.
4. Open `http://<server-name>:7400` from a PC, sign in as the admin, and add the trainers.

## Everyday commands

```sh
systemctl status logivision-class
journalctl -u logivision-class -f          # server messages (also in /var/lib/logivision/class-server.log)
sudo systemctl restart logivision-class
```

**Update:** download the newer release, unpack it, and run `sudo ./install-linux.sh` from its folder. Settings,
accounts and progress are kept.

**Remove:** `sudo ./install-linux.sh --uninstall` removes the program and the service. The settings in
`/var/lib/logivision` and the SQL Server database are left in place.

**Forgot the admin password:** run the setup step directly; it resets that admin's password:

```sh
sudo -u logivision LV_DATA_DIR=/var/lib/logivision LV_ADMIN_PASSWORD='new-password' \
  /opt/logivision/LogiVisionClassServer --setup --sql "…" --admin admin
```

## Where things are

| Path | What |
|---|---|
| `/opt/logivision/LogiVisionClassServer` | The program |
| `/var/lib/logivision/class-server.config` | Port and database connection string (readable by the service account only) |
| `/var/lib/logivision/class-server.log` | Server log |
| `/etc/systemd/system/logivision-class.service` | The service |
| SQL Server database `LogiVisionClass` | Accounts and progress: back this up with your usual SQL Server backups |

## Building it yourself

Needs the .NET 8 SDK:

```sh
dotnet publish LogiVisionClassServer.csproj -c Release -r linux-x64 -o out
LV_SMOKE_SQL="Server=sqlhost;User Id=sa;Password=...;TrustServerCertificate=True" out/LogiVisionClassServer --smoke-test
```

The smoke test serves the page and runs a full class test (admin, trainer, student, saved progress) in a
temporary database, then deletes it. Then copy `out/LogiVisionClassServer` next to `deploy/linux/install-linux.sh`
and run the script.
