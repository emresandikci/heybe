# @heybejs/core

The [Heybe](https://github.com/emresandikci/heybe) server: an open source backend in a single binary with a database, auth, file storage, realtime and an admin dashboard, written in TypeScript on Bun.

Run it with [Bun](https://bun.sh) 1.4.4 or newer:

```sh
bunx @heybejs/core serve
```

Or install the `heybe` command:

```sh
bun add -g @heybejs/core
heybe serve
```

The dashboard is at http://127.0.0.1:8090/_/ and the REST API at http://127.0.0.1:8090/api/. The release binary, the install script and the Docker image run the same server without Bun: see [Getting started](https://emresandikci.github.io/heybe/getting-started).

Add it as a dev dependency to get editor types for `hb_hooks` and `hb_migrations`:

```sh
bun add -d @heybejs/core
```

## Documentation

https://emresandikci.github.io/heybe/

## License

[MIT](LICENSE)
