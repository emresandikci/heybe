# Docker

```bash
docker run -d -p 8090:8090 -v hb_data:/heybe/hb_data ghcr.io/emresandikci/heybe
```

Images are published for `linux/amd64` and `linux/arm64` and tagged `latest`, `x`, `x.y` and `x.y.z`. Pin an exact `x.y.z` tag in production.

The image has a health check that calls `GET /api/health` on port 8090 every 30 seconds. The endpoint runs a query against the database, so a broken database marks the container unhealthy. If you change the port with `--http`, override the check with `--health-cmd`.

## Paths

| Path                   | Contents                       |
| ---------------------- | ------------------------------ |
| `/heybe/hb_data`       | Database, uploaded files, logs |
| `/heybe/hb_migrations` | Your migrations                |
| `/heybe/hb_hooks`      | Your hooks and routes          |

Mount a volume on `hb_data`, or the database is lost when the container is removed. Mount `hb_hooks` and `hb_migrations` from your project to load your own code:

```bash
docker run -d -p 8090:8090 \
  -v hb_data:/heybe/hb_data \
  -v ./hb_hooks:/heybe/hb_hooks \
  -v ./hb_migrations:/heybe/hb_migrations \
  ghcr.io/emresandikci/heybe
```

## Create a superuser

```bash
docker exec <container> heybe superuser upsert <email> <password> --dir /heybe/hb_data
```

Do this before the port is reachable from the internet: until a superuser exists, the setup link in `docker logs` is the only way into the dashboard. For a server, also pin the tag and add `--restart unless-stopped` (see [Deploying](/deploying#docker)).

## Windows

There is no Windows container image. Windows hosts can run the Linux image with Docker Desktop (WSL2).
