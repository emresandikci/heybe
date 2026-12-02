# Realtime

Realtime uses server-sent events (SSE). A client opens one stream at `/api/realtime`, receives a client id, then tells the server which topics to subscribe to.

## With the client

```ts
const unsubscribe = await heybe
  .records("posts")
  .subscribe("*", ({ action, record }) => {}, {
    where: { status: "published" },
    expand: { author: true },
  });
await heybe.records("posts").subscribe("RECORD_ID", (e) => {});

await unsubscribe();

// listen returns the unsubscribe function at once
const stop = heybe
  .records("posts")
  .listen("*", ({ action, record }) => {}, { onError: (err) => {} });
stop();

await heybe.records("posts").unsubscribe("RECORD_ID");
await heybe.records("posts").unsubscribe(); // every topic of the collection
```

- `"*"` subscribes to the whole collection, a record id to one record.
- `action` is `create`, `update` or `delete`.
- `where` and `expand` apply per subscription.
- `listen` takes the same arguments as `subscribe` and returns the unsubscribe function directly instead of a promise. Use it in effects: `useEffect(() => heybe.records("posts").listen("*", fn), [])`. It is safe to stop before the connection is up or to stop twice, and no handler runs after stopping.
- If the first connection or the subscription fails, `listen` calls `onError` once and drops the listener; without `onError` it logs with `console.error`. It does not retry a failed first connect, so call `listen` again.
- A client only receives events for records its auth may read under the collection's rules (see [Collections and rules](/collections-and-rules)).
- When an update makes a record unreadable for a subscriber (a comment set to hidden, a record leaving the subscription's `where`), that subscriber gets a `delete` with the old record, so it can drop the record from its screen. PocketBase sends nothing here. Only the updated record is checked: records whose visibility depends on another record that changed (for example comments whose rule reads `post.author`) get no event when that other record changes.

The client reads the stream with `fetch`, so it works in browsers, Bun and Node without `EventSource`. The first subscription opens the connection and the last unsubscribe closes it.

### Connection events

```ts
await heybe.realtime.subscribe("HB_CONNECT", ({ clientId }) => {});
heybe.realtime.onDisconnect = (activeTopics) => {};
```

### Reconnecting

A lost connection reconnects after 200, 300, 500, 1000, 1200, 1500, then every 2000 ms, and every topic is subscribed again. When the auth record changes (a login as another record or `clear()`), an open connection reconnects so events follow the new auth. A refreshed token for the same record keeps the connection and sends the subscriptions again.

## Without the client

1. `GET /api/realtime` opens the stream. The server sends `HB_CONNECT` first, with `{"clientId": "..."}`. It also sends `PB_CONNECT` with the same data, so clients written for PocketBase keep working. The client above listens for `HB_CONNECT`.
2. `POST /api/realtime` with `{"clientId": "...", "subscriptions": ["posts/*", "posts/RECORD_ID"]}` sets the topics.

Each event has the topic as its name and `{"record": {...}, "action": "create"}` as data.

## Limits

The server closes a stream after 5 minutes without a message and after 30 minutes in total, and when the client stops reading and more than 1000 messages wait for it. The client reconnects on its own. If you use SSE directly, reconnect and subscribe again.
