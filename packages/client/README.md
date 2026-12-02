# @heybejs/client

Typed client for [Heybe](https://github.com/emresandikci/heybe): auth, records, files, realtime and queries, for browsers and Node.

```sh
npm install @heybejs/client @heybejs/query
```

`@heybejs/query` is a peer dependency: the generated collection types augment it, so the app and the client must share one copy.

## Types

`heybe typegen` (and `heybe serve` in dev mode) writes `hb-env.d.ts` (`--out` sets another path), which adds every collection to the `Collections` interface of `@heybejs/query`. Keep the file inside your tsconfig `include` (or reference it once with `/// <reference path="./hb-env.d.ts" />`) and the client picks it up:

```ts
import { createClient, type Collections, type Where } from "@heybejs/client";

const heybe = createClient("http://127.0.0.1:8090");
const where: Where<Collections["posts"]> = { status: "published" };
const page = await heybe.records("posts").findMany({ where }); // typed items
```

`Where`, `OrderBy`, `Expand`, `ListResult`, `Relation`, `WithExpand`, `Collections` and `CollectionName` are re-exported from `@heybejs/client`.

## Records

```ts
import { createClient } from "@heybejs/client";

const heybe = createClient("http://127.0.0.1:8090");
const posts = heybe.records("posts");

const page = await posts.findMany({
  where: { status: "published", views: { gt: 5 } },
  orderBy: { created: "desc" },
  expand: { author: true },
  page: 1,
  perPage: 20,
});
page.items[0]?.expand?.author?.email;

const post = await posts.findOne("RECORD_ID", { expand: { author: true } });
const first = await posts.findFirst({ where: { slug: "hello" } });
await posts.create({ title: "Hello", cover: new File([bytes], "cover.png") });
await posts.update(post.id, { title: "Renamed", "tags+": "new" });
await posts.delete(post.id);
```

Collection types come from the generated `Collections` interface; an unknown collection name is typed loosely. `findMany` returns `totalItems: -1` with `count: false`. `findFirst` rejects with a 404 `HeybeError` when nothing matches.

Requests are auto-cancelled: a new request with the same key (`METHOD + path`) aborts the pending one. Pass `requestKey: null` per request to opt out, or set `autoCancel: false` on the client.

Raw filters: `findMany` and `findFirst` also accept raw `filter` and `sort` strings in the filter syntax, for user-typed input. They are sent unchanged and joined with `where` and `orderBy`: `(where) && (filter)` and `orderBy,sort`. `collections.findMany`, `logs.findMany` and `logs.stats` accept them too.

On a multi-value field (`select` with `maxSelect > 1`, `relation`, `file`), the filter `tags?="x"` (`anyEq`) matches nothing. Use `each` instead: `where: { tags: { each: { anyEq: "x" } } }` (`tags:each?="x"`).

## Auth

```ts
const heybe = createClient("http://127.0.0.1:8090", {
  authStore: localStorageStore(), // default in browsers; memoryStore() elsewhere
  autoRefreshThreshold: 300,
});
const users = heybe.auth("users");

await users.methods();
await users.withPassword("a@example.com", "secret", { expand: { team: true } });
const { otpId } = await users.requestOTP("a@example.com");
await users.withOTP(otpId, "123456");
await users.refresh();

heybe.authStore.token;
heybe.authStore.record;
heybe.authStore.onChange((token, record) => {});

await users.logout(); // ends this session on the server and clears the store
await users.logoutAll(); // ends every session of the signed-in record
const sessions = await users.sessions(); // [{ id, userAgent, ip, created, lastUsed, current }]
await users.revokeSession(sessions[0].id);
```

`logout()` ends the session on the server, so the token stops working everywhere it was copied to. `authStore.clear()` only forgets the token in this client. Superusers can pass `{ recordId }` to `logoutAll` and `sessions` for any record.

Every successful auth call saves the token and record to `heybe.authStore`. `memoryStore()` keeps them in memory; `localStorageStore(key?, storage?)` persists them and follows changes from other tabs.

MFA: when the first factor needs a second one, it rejects with a 401 `HeybeError` whose `response.mfaId` goes to the second factor:

```ts
try {
  await users.withPassword("a@example.com", "secret");
} catch (err) {
  if (!(err instanceof HeybeError) || !err.response.mfaId) throw err;
  const { otpId } = await users.requestOTP("a@example.com");
  await users.withOTP(otpId, code, { mfaId: String(err.response.mfaId) });
}
```

Also available: `withOAuth2Code`, `impersonate(recordId, seconds)` (returns a new client holding the impersonated auth, the caller's store is untouched), `requestVerification`/`confirmVerification`, `requestPasswordReset`/`confirmPasswordReset`, `requestEmailChange`/`confirmEmailChange`.

`autoRefreshThreshold` (seconds): before each request, when the stored token expires within the threshold, the client runs one shared `auth-refresh` and sends the request with the new token. A failed refresh leaves the store as it is. For superusers, `withPassword(identity, password, { autoRefreshThreshold })` also logs in again with the same credentials when the token is invalid or the refresh fails, until the store is cleared or holds another record.

## OAuth2

```ts
// browser: opens a centered popup and waits for the provider redirect
await heybe.auth("users").withOAuth2({ provider: "google" });

// Bun, Node or a custom window: open the URL yourself
await heybe.auth("users").withOAuth2({
  provider: "github",
  scopes: ["read:user", "user:email"],
  createData: { name: "New user" },
  urlCallback: (url) => openInBrowser(url),
  signal: AbortSignal.timeout(120_000),
});
```

`withOAuth2` uses the realtime OAuth2 flow: it reads the provider from `methods()`, opens its own realtime connection, subscribes to `@oauth2`, and passes the provider's auth URL (with `state` set to the realtime client id and `redirect_uri` set to the server's `/api/oauth2-redirect`) to the popup or `urlCallback`. When the redirect arrives with a matching `state`, the code is exchanged with `withOAuth2Code` and the store is saved. Without `urlCallback` outside a browser it rejects. A state mismatch, a provider error, a lost realtime connection or an aborted `signal` rejects with a `HeybeError`; every outcome closes the popup and the realtime connection.

## Realtime

```ts
const unsubscribe = await heybe
  .records("posts")
  .subscribe("*", ({ action, record }) => {}, {
    where: { status: "published" },
    expand: { author: true },
  });
await heybe.records("posts").subscribe("RECORD_ID", (e) => {});

await unsubscribe();

// listen returns the unsubscribe function at once: use it in effects
const stop = heybe
  .records("posts")
  .listen("*", ({ action, record }) => {}, { onError: (err) => {} });
stop();

await heybe.records("posts").unsubscribe("RECORD_ID");
await heybe.records("posts").unsubscribe(); // every topic of the collection

await heybe.realtime.subscribe("HB_CONNECT", ({ clientId }) => {});
heybe.realtime.onDisconnect = (activeTopics) => {};
```

`listen` takes the same arguments as `subscribe` plus `onError`, and returns the unsubscribe function directly instead of a promise, so `return heybe.records("posts").listen(...)` works as a React `useEffect` cleanup. A failed first connection or subscription goes to `onError` once (without it, `console.error` is used) and drops the listener. Calling the returned function twice is safe, and no handler runs after it.

Realtime reads the SSE stream with `fetch`, so it works in browsers, Bun and Node without `EventSource`. The first subscription opens the connection and the last unsubscribe closes it. A lost connection reconnects after 200, 300, 500, 1000, 1200, 1500, then every 2000 ms, and every topic is subscribed again. When the auth record changes (a login as another record or `clear()`), an open connection reconnects so events follow the new auth. A new token for the same record (a refresh) keeps the connection and sends the subscriptions again.

## Files and batch

```ts
const post = await heybe.records("posts").create({
  title: "hello",
  images: [new File([bytes], "a.png")],
});
// append to existing files: keep the stored names, add new files
await heybe.records("posts").update(post.id, {
  images: [...post.images, new File([bytes], "b.png")],
});

heybe.files.url(post, post.images[0], { thumb: "100x100", download: true });
const token = await heybe.files.token(); // for protected files
heybe.files.url(post, post.images[0], { token });

const batch = heybe.batch();
batch
  .records("posts")
  .create({ title: "a", cover: new File([bytes], "c.png") });
batch
  .records("posts")
  .update("RECORD_ID", { title: "b" }, { expand: { author: true } });
batch.records("posts").upsert({ id: "RECORD_ID", title: "c" });
batch.records("posts").delete("RECORD_ID");
const results = await batch.send(); // [{ status, body }, ...]
```

`files.url` returns `""` when the filename, the record id or both collection fields are missing. A batch is sent as one multipart request to `POST /api/batch`, so batch must be enabled in the settings. In a batch, a mixed array of stored names and new files keeps the names in the body and sends the files under `key+`.

## Superuser services

These need a superuser token (`heybe.auth("_superusers").withPassword(...)`).

```ts
await heybe.collections.create({ name: "posts", type: "base", fields: [...] });
await heybe.collections.findMany({ where: { name: { like: "post" } } });
await heybe.collections.update("posts", { listRule: "" });
await heybe.collections.import(collections, true); // deleteMissing
await heybe.collections.truncate("posts");
await heybe.collections.delete("posts");
await heybe.collections.scaffolds();

await heybe.settings.get();
await heybe.settings.update({ meta: { appName: "Acme" } });
await heybe.settings.testEmail("users", "a@b.c", "verification");
await heybe.settings.generateAppleClientSecret(clientId, teamId, keyId, privateKey, 3600);
await heybe.settings.testS3("storage"); // or "backups"

await heybe.crons.list();
await heybe.crons.run("__hbDBOptimize__");
await heybe.health.check();
```

### Logs

```ts
const { items } = await heybe.logs.findMany({
  where: { "data.status": { gte: 400 } },
  orderBy: { created: "desc" },
  perPage: 50,
});
await heybe.logs.findOne(items[0].id);
await heybe.logs.stats({ where: { level: { gte: 4 } } }); // hourly counts
await heybe.logs.truncate();
```

### Backups

```ts
await heybe.backups.create("before-upgrade.zip"); // name is optional
await heybe.backups.list();
await heybe.backups.upload(file);
const token = await heybe.files.token();
const url = heybe.backups.downloadURL(token, "before-upgrade.zip");
await heybe.backups.restore("before-upgrade.zip"); // the server restarts
await heybe.backups.delete("before-upgrade.zip");
```

### SQL

```ts
const { columns, rows, affectedRows } = await heybe.sql.run(
  "SELECT id, email FROM users",
);
```

## Documentation

https://emresandikci.github.io/heybe/client

## License

[MIT](LICENSE)
