# Hello

The smallest Heybe app: a `messages` collection, one hook and one static page that lists messages, adds one and shows new ones live. There is no install and no build step.

```bash
heybe serve
```

Run it in this directory (or `bunx @heybejs/core serve`), then open http://127.0.0.1:8090/.

- `hb_migrations/` creates the `messages` collection with public list, view and create rules.
- `hb_hooks/hello.ts` trims each message before it is saved, and serves `index.html` at `/`.
- `index.html` uses `@heybejs/client` and the realtime stream. Open the page in two tabs to see messages arrive live.

The page loads `@heybejs/client` from `cdn.jsdelivr.net`, a third-party request made by the visitor's browser. To avoid it, bundle the client into your own page.
