# Deploying

[Getting started](/getting-started) runs Heybe in a terminal on your own machine: it listens on `127.0.0.1:8090`, keeps its data in the directory you started it from, and stops when you close the terminal. That is right for development. On a server Heybe has to keep running, be reachable over HTTPS and keep its data safe, which takes the steps on this page.

## Before you go live

- Run the release binary or the Docker image, at a fixed version. `bunx` resolves the package from npm on every start and can pick up a newer version, so keep it for development.
- Give the data a fixed place with `--dir`.
- Create the first superuser before the server is reachable from the internet.
- Run Heybe as a service (systemd, or Docker with a restart policy) so it comes back after a crash or a reboot.
- Serve HTTPS, from a reverse proxy or the built-in Let's Encrypt support.
- Set `--origins` to your own domains.
- Behind a reverse proxy, set `trustedProxy` so rate limiting sees each client (see below).
- Encrypt the stored settings with `--encryptionEnv` (see below).
- Copy backups off the server.
- Leave out `--dev`: it prints every SQL statement to the console.

## One command setup

On a Linux server with systemd, one command does the steps below for you. Run it as root:

```bash
curl -fsSL https://raw.githubusercontent.com/emresandikci/heybe/main/scripts/install.sh | sudo sh -s -- --server
```

It installs the binary into `/opt/heybe`, creates the `heybe` user and the `hb_data`, `hb_hooks` and `hb_migrations` directories, asks for a domain (leave it empty to listen on `127.0.0.1:8090` only) and for the first superuser's email and password, creates the superuser before the first start, writes `/etc/systemd/system/heybe.service` and starts it. Without a domain, Heybe runs behind your reverse proxy, so on a new data directory the script also sets `trustedProxy` to `X-Forwarded-For` (see [Settings worth checking](#settings-worth-checking)). It does this with a migration file, `hb_migrations/<time>_hb_server_defaults.js`, that runs once on the first start. Change the setting in the dashboard later. With a domain, the service serves HTTPS with Let's Encrypt and sets `--origins` to that domain, so ports 80 and 443 must be reachable. At the end it prints the dashboard and API URLs, the logs command and the update command.

For a run without a terminal, set `HEYBE_DOMAIN`, `HEYBE_SUPERUSER_EMAIL` and `HEYBE_SUPERUSER_PASSWORD`. Set `HEYBE_VERSION` to pin a version. If `/opt/heybe/hb_data` already holds a database, the superuser step is skipped.

The service is hardened: `NoNewPrivileges`, `ProtectSystem=strict` (only `/opt/heybe` is writable), `ProtectHome`, `PrivateTmp` and `LimitNOFILE=65536`, since each realtime connection holds an open socket. The binary is owned by root, so the `heybe` user cannot change it; `hb_data`, `hb_hooks` and `hb_migrations` belong to `heybe`.

Run the same command again to update. It stops the service, copies the database files to `/opt/heybe/backups-pre-update/<time>/`, keeps the old binary as `/opt/heybe/heybe.prev`, installs the new one and starts Heybe. Then it checks `/api/health` for up to 30 seconds. If Heybe does not become healthy, the script prints the rollback steps: stop the service, move `heybe.prev` back to `heybe`, delete the current `*.db*` files in `hb_data`, copy the backed-up files in, and start the service. Your data and the service file are kept. The service file is rewritten only when you set `HEYBE_DOMAIN` (an empty value switches back to `127.0.0.1:8090`), except that a service file from an older version of the script gets the hardening lines added. Old copies in `backups-pre-update` are not removed, so delete them when you no longer need them.

The script refuses to run on macOS, without root, or without systemd. The rest of this page describes the same setup step by step.

## Install on the server

The install script works on Linux servers too. Install into `/opt/heybe` and pin the version:

```bash
curl -fsSL https://raw.githubusercontent.com/emresandikci/heybe/main/scripts/install.sh \
  | sudo env HEYBE_INSTALL_DIR=/opt/heybe HEYBE_VERSION=1.2.0 sh
```

Or download the archive from [GitHub Releases](https://github.com/emresandikci/heybe/releases), check it against `checksums.txt` and unzip `heybe` into `/opt/heybe`.

Run Heybe as its own user, not as root:

```bash
sudo useradd --system --home-dir /opt/heybe --shell /usr/sbin/nologin heybe
sudo chown -R heybe: /opt/heybe
```

## Create the first superuser

Until a superuser exists, the setup link Heybe prints on start is the only way into the dashboard, so anyone who reaches it first could take the server. Create the superuser before the first start:

```bash
sudo -u heybe /opt/heybe/heybe superuser upsert admin@example.com 'a-long-password' --dir /opt/heybe/hb_data
```

See [Create the first superuser](/getting-started#create-the-first-superuser) for the setup link.

## Run as a service

```ini
# /etc/systemd/system/heybe.service
[Unit]
Description=Heybe
After=network.target

[Service]
User=heybe
WorkingDirectory=/opt/heybe
ExecStart=/opt/heybe/heybe serve --dir /opt/heybe/hb_data --http 127.0.0.1:8090 --origins https://example.com
Restart=always
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=/opt/heybe
ProtectHome=true
PrivateTmp=true
LimitNOFILE=65536

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now heybe
sudo journalctl -u heybe -f   # logs, including the setup link if there is no superuser yet
```

`hb_hooks` and `hb_migrations` are read from `/opt/heybe`, next to the data directory. `--origins` takes a comma-separated list.

This setup listens on `127.0.0.1:8090` only. Put a reverse proxy (nginx, Caddy) in front of it for HTTPS, or let Heybe serve HTTPS itself as below.

## HTTPS with Let's Encrypt

Pass your domain to `serve`:

```bash
heybe serve example.com
```

Ports 80 and 443 must be reachable from the internet. With a domain, Heybe listens on `0.0.0.0:80` and `0.0.0.0:443`, requests a certificate, and redirects HTTP to HTTPS. The certificate is cached in the data directory and checked for renewal every 12 hours. `--https` needs a domain: Let's Encrypt cannot issue a certificate for an IP address.

In the systemd service, put the domain in `ExecStart` and drop `--http`. The `heybe` user needs permission to open ports below 1024:

```ini
[Service]
User=heybe
AmbientCapabilities=CAP_NET_BIND_SERVICE
ExecStart=/opt/heybe/heybe serve example.com --dir /opt/heybe/hb_data --origins https://example.com
```

## Docker

Mount a volume on `/heybe/hb_data`, pin the image tag and set a restart policy:

```bash
docker run -d --restart unless-stopped -p 127.0.0.1:8090:8090 \
  -v hb_data:/heybe/hb_data \
  ghcr.io/emresandikci/heybe:1.2.0
```

Create the superuser with `docker exec` before you expose the port. See [Docker](/docker).

## Updating

Back up first (see below). Then install the new version over the old one and restart:

```bash
curl -fsSL https://raw.githubusercontent.com/emresandikci/heybe/main/scripts/install.sh \
  | sudo env HEYBE_INSTALL_DIR=/opt/heybe HEYBE_VERSION=<new version> sh
sudo systemctl restart heybe
```

With Docker, pull the new tag and recreate the container with the same volume. Pending migrations run on start.

## Backups

Backups are zip files of the data directory. Create, download, upload, restore and delete them in the dashboard, or with `heybe.backups` in the [client](/client).

- Backups are stored in `hb_data/backups`, or on S3 when you enable it in the backup settings.
- Automatic backups use a cron expression in the backup settings (`cron`) and keep the newest `cronMaxKeep` (default 3). A failed automatic backup emails the superusers.
- A restore restarts the server. The Windows binary cannot restore in place: restore on Linux, macOS or in Docker.

A backup holds the whole data directory except the backups themselves: the database (password hashes, the settings with the SMTP and S3 secrets, token secrets), the logs and the uploaded files (unless they are on S3). The settings stay encrypted inside a backup when `--encryptionEnv` is on, so restore it with the same key. Treat backup files like the live data. A restore replaces all current data with the backup.

Copy backups off the server. A backup on the same disk does not survive the disk.

## Settings worth checking

- `--origins`: the default `*` allows every CORS origin. Set your own origins.
- `--encryptionEnv NAME`: the settings hold the SMTP password and the S3 secrets in plain text in the database. Put a 32 character key in an environment variable (for example `HB_SETTINGS_KEY`) and start with `heybe serve --encryptionEnv HB_SETTINGS_KEY`: the settings are then stored encrypted (AES-256-GCM, the same format PocketBase uses). Settings that were stored in plain text are encrypted when the server starts, and plain or encrypted values are both read. Keep the key safe and use the same key on every start: with a wrong key, a missing variable or without the flag the server fails with an error instead of starting. Turning the flag off again is not automatic: the settings stay encrypted until you start with the flag once more.
- Superuser IPs: `heybe superuser ips <ip or cidr>...` limits superuser access to the listed addresses.
- `--automigrate`: changing a collection in the dashboard writes a migration file into `hb_migrations` on the server. If your migrations come from git, start the server with `--automigrate=false` so the server does not grow files that exist only there.
- Rate limiting: it is on by default and limits requests per client IP: 2 auth requests (logins, OTP and password reset requests) per 3 seconds, 20 creates per 5 seconds, 3 batch requests per second and 300 API requests per 10 seconds. Superusers and the excluded IPs are not limited. Adjust the rules in the settings. Behind a reverse proxy, set `trustedProxy` (next item), or all clients share the proxy's limit. Data directories created before rate limiting was on by default, and settings imported from PocketBase, keep their stored value: check that it is enabled.
- Client IP behind a reverse proxy: Heybe uses the address of the direct connection unless the `trustedProxy` setting lists headers to read (for example `X-Forwarded-For`). Without it, every client looks like the proxy: rate limits are shared, and logs and the superuser IP list see the proxy's address. Only list a header your proxy sets itself, because a client can send any header. By default the last address in the header is used (`useLeftmostIP` picks the first).
- Logs: each request stores its URL, status, user agent, referer and the client IP (`logs.logIP`, on by default). The signed-in user's id is stored only when `logs.logAuthId` is on. Logs older than `logs.maxDays` (5 by default) are deleted.
