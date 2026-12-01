# Getting started

This page runs Heybe on your own machine, to build and try things. Running it on a server for real users takes a few more steps, covered in [Deploying](/deploying).

## Install

Pick the way that fits your setup. Every option gives you the same `heybe` command.

### Install script (macOS and Linux)

```bash
curl -fsSL https://raw.githubusercontent.com/emresandikci/heybe/main/scripts/install.sh | sh
```

The script downloads the archive for your system from GitHub Releases, checks it against `checksums.txt` and puts the binary in `~/.heybe/bin`. Set `HEYBE_INSTALL_DIR` to install somewhere else and `HEYBE_VERSION` to pick a version:

```bash
curl -fsSL https://raw.githubusercontent.com/emresandikci/heybe/main/scripts/install.sh | HEYBE_VERSION=1.2.0 sh
```

On a Linux server, add `--server` to set up a production service (user, first superuser, systemd unit, HTTPS) in one go. See [One command setup](/deploying#one-command-setup).

### Bun

With [Bun](https://bun.sh) 1.4.4 or newer, run it without installing:

```bash
bunx @heybejs/core serve
```

Or install the `heybe` command globally:

```bash
bun add -g @heybejs/core
heybe serve
```

The npm package contains the same server and dashboard as the binary, so this is a good fit for development when you already use Bun. On a server, use the binary or Docker: `bunx` resolves the package from npm on every start and can pick up a newer version.

### Release archive

Download the archive for your platform from [GitHub Releases](https://github.com/emresandikci/heybe/releases), unzip it and run `./heybe`. Each release has a `checksums.txt` with the SHA-256 of every archive. This is the only option for Windows, and a good one for servers: a single file with no runtime to install.

### Docker

```bash
docker run -d -p 8090:8090 -v hb_data:/heybe/hb_data ghcr.io/emresandikci/heybe
```

See [Docker](/docker) for the paths to mount.

## Start the server

```bash
heybe serve
```

On the first start Heybe prints a link to create the first superuser (see [Create the first superuser](#create-the-first-superuser)). After that:

- Dashboard: http://127.0.0.1:8090/_/
- REST API: http://127.0.0.1:8090/api/

The server runs in the foreground and listens on `127.0.0.1:8090`, so only this machine can reach it, and it stops when you close the terminal. That is what you want while developing. To keep it running on a server, see [Deploying](/deploying).

## Where your project lives

Heybe works in the directory you run it from, however you installed it. Run `heybe serve` inside `~/projects/blog` and you get:

```
~/projects/blog/
  hb_data/         database, uploaded files and logs, created on the first start
  hb_migrations/   your migrations, read on start
  hb_hooks/        your hooks and routes, read on start
```

`bunx` and `bun add -g` keep the package itself in Bun's cache or global directory, but your data never goes there. Use `--dir` to put the data somewhere else; `hb_migrations` and `hb_hooks` are then looked up next to that directory. `--migrationsDir` and `--hooksDir` point to other directories:

```bash
heybe serve --dir /var/lib/blog/hb_data
```

Keep `hb_migrations` and `hb_hooks` in git with the rest of your app, and leave `hb_data` out of it.

## Create the first superuser

The dashboard needs a superuser. Until one exists, every `heybe serve` start prints a setup link to the terminal:

```
(!) Launch the URL below in the browser if it hasn't been open already to create your first superuser account:
http://127.0.0.1:8090/_/#/hbinstall/<token>
```

Open it and enter an email and password. The link works for 30 minutes. When it has expired, restart the server for a new one.

If you open `/_/` without the link, the dashboard sends you to a setup page instead of the sign-in page. It explains where to find the link (the terminal, `journalctl -u heybe` or `docker logs`) and has a field to paste it. You can paste the whole link or just the token, and it continues to the same form. The link is still required: the page alone cannot create a superuser. Once a superuser exists, the setup pages redirect to the sign-in page.

You can also skip the link and create the superuser from the command line, in the directory you run Heybe from (or with the same `--dir`):

```bash
heybe superuser upsert admin@example.com 'a-long-password'
```

`superuser` also has `create`, `update`, `delete`, `otp` and `ips`.

The setup link is the only way in without a superuser, so whoever can read the server's output owns the server. On a server, create the superuser before it is reachable from the internet (see [Deploying](/deploying#create-the-first-superuser)).

## Create a collection and read it

In the dashboard, create a base collection named `posts` with a `title` text field. Then set its list rule and create rule to an empty string to let anyone read and add records (see [Collections and rules](/collections-and-rules)). A new collection has no records, so the list is empty:

```bash
curl http://127.0.0.1:8090/api/collections/posts/records
```

```json
{ "page": 1, "perPage": 30, "totalItems": 0, "totalPages": 0, "items": [] }
```

Add a record and read the list again:

```bash
curl -X POST http://127.0.0.1:8090/api/collections/posts/records \
  -H 'content-type: application/json' \
  -d '{"title": "Hello"}'
```

```json
{
  "collectionId": "hbc_1234567890",
  "collectionName": "posts",
  "id": "mhqk5ysyfkw172w",
  "title": "Hello"
}
```

The list now returns that record in `items`, next to the same `page`, `perPage`, `totalItems` and `totalPages` fields. A record that fails validation returns a `400` with the problem per field, for example `{"status":400,"message":"Failed to create record.","data":{"title":{"code":"validation_required","message":"Cannot be blank."}}}`.

Or with the client (see [Client](/client)):

```ts
import { createClient } from "@heybejs/client";

const heybe = createClient("http://127.0.0.1:8090");
await heybe.records("posts").create({ title: "Hello" });
const page = await heybe.records("posts").findMany({ perPage: 20 });
```

To see a collection, a hook and realtime working together in one page, run [`examples/hello`](https://github.com/emresandikci/heybe/tree/main/examples/hello).

## Commands and flags

Run `heybe --help` for the full list. The commands are `serve`, `superuser`, `migrate`, `import` and `typegen`.

Global flags work on every command:

| Flag                     | Meaning                                                                                                                                 | Default           |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| `--dir <path>`           | Data directory                                                                                                                          | `./hb_data`       |
| `--hooksDir <path>`      | Directory with hooks and routes                                                                                                         | `./hb_hooks`      |
| `--migrationsDir <path>` | Directory with migrations                                                                                                               | `./hb_migrations` |
| `--automigrate`          | Write a migration file when collections change in the dashboard or API                                                                  | `true`            |
| `--encryptionEnv <name>` | Name of an env variable with a 32 character key that encrypts the stored settings (see [Deploying](/deploying#settings-worth-checking)) | off               |
| `--dev`                  | Print logs and SQL statements to the console, and write types                                                                           | off               |

The hooks and migrations directories default to siblings of the data directory.

`serve` has its own flags:

| Flag               | Meaning              | Default                                         |
| ------------------ | -------------------- | ----------------------------------------------- |
| `--http <addr>`    | HTTP listen address  | `127.0.0.1:8090`, or `0.0.0.0:80` with a domain |
| `--https <addr>`   | HTTPS listen address | none, or `0.0.0.0:443` with a domain            |
| `--origins <list>` | Allowed CORS origins | `*`                                             |

## Next

- Run it in a container: [Docker](/docker)
- Put it on a server: [Deploying](/deploying)
- Start from the smallest app: the [hello example](https://github.com/emresandikci/heybe/tree/main/examples/hello)
- See a full app: the [blog example](https://github.com/emresandikci/heybe/tree/main/examples/blog)
