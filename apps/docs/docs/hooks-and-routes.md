# Hooks and routes

Put TypeScript or JavaScript files in `hb_hooks`, next to `hb_data`. The binary loads them on start, in file name order, with no build step. `--hooksDir` points to another directory.

Each file must export a function as its default export. It receives the app and registers what it needs. Files that end in `.d.ts` or `.test.ts` are skipped. A file that throws, or does not export a function, stops the start with `failed to load hooks <file>`.

## Editor types

The binary provides `@heybejs/core` to these files itself, so nothing needs to be installed to run them. For autocompletion and type checks in your editor, add it as a dev dependency next to `hb_hooks`:

```bash
bun add -d @heybejs/core
```

The binary keeps using its own copy at runtime.

## Classes

```ts
// hb_hooks/posts.ts
import { RecordHooks, Route } from "@heybejs/core";

class PostHooks extends RecordHooks {
  collection = "posts";

  async onCreate(e) {
    e.record.set("slug", slugify(e.record.get("title")));
    return e.next();
  }
}

class HelloRoute extends Route {
  method = "GET";
  path = "/hello/{name}";

  async handle(e) {
    return e.json(200, { message: `Hello ${e.params.name}` });
  }
}

export default (app) => app.register(PostHooks, HelloRoute);
```

`RecordHooks` binds each method you define to the matching hook of one `collection`. The method names drop the `Record` part of the hook name: `onValidate`, `onCreate`, `onCreateExecute`, `onAfterCreateSuccess`, `onAfterCreateError`, and the same for `Update` and `Delete`, plus `onEnrich`, `onListRequest`, `onViewRequest`, `onCreateRequest`, `onUpdateRequest`, `onDeleteRequest`, the auth request hooks (`onAuthRequest`, `onAuthWithPasswordRequest`, `onAuthWithOAuth2Request`, `onAuthRefreshRequest`, `onAuthWithOTPRequest`, and the password reset, verification, email change and OTP request hooks), the mailer hooks (`onMailerPasswordResetSend` and others) and `onFileDownloadRequest` and `onFileTokenRequest`. Set `priority` to order handlers.

`Route` takes `method`, `path`, an optional `middlewares` array and a `handle` method.

## Functions

```ts
// hb_hooks/hello.ts
export default (app) => {
  app.onRecordCreate("posts", async (e) => e.next());
  app.get("/hello/{name}", (e) => e.json(200, { message: "Hello" }));
};
```

Call `e.next()` to continue to the next handler and the default behavior. Not calling it stops the chain.

## Routes and middleware

The app has the router methods `get`, `post`, `put`, `patch`, `delete`, `head`, `options`, `any`, `group` and `use`. Path parameters are written `{name}` and read from `e.params`. A group takes a prefix and can carry middleware:

```ts
import { requireAuth } from "@heybejs/core";

export default (app) => {
  const api = app.group("/api/my").use(requireAuth());
  api.get("/ping", (e) => e.json(200, { ok: true }));
};
```

`requireAuth(...collections)`, `requireSuperuserAuth()` and `requireSuperuserOrOwnerAuth()` are exported from `@heybejs/core`.

`app.get`, `app.post` and the other route methods are open to everyone. Add `requireAuth()` or another middleware to a route or group that needs a signed-in user. Code that reads or writes records with `app.records(name)` does not go through the collection's API rules, so check permissions yourself.

## Built-in middleware

Every request passes through a set of middleware that Heybe adds itself. Each has an ID constant exported from `@heybejs/core`, so you can remove it or replace it. Lower priority numbers run first.

| Constant                                                                                                                                                 | What it does                                                                                          | Applies                                    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| `CORS_ID`                                                                                                                                                | Sets the CORS headers and answers preflight requests. Allowed origins come from the `--origins` flag. | All routes (default `*`)                   |
| `ACTIVITY_LOGGER_ID`                                                                                                                                     | Writes each request to the logs.                                                                      | All routes, unless `logs.maxDays` is 0     |
| `PANIC_RECOVER_ID`                                                                                                                                       | Turns an unexpected error into an API error response.                                                 | All routes                                 |
| `LOAD_AUTH_TOKEN_ID`                                                                                                                                     | Reads the auth token from the `Authorization` header and sets `e.auth`.                               | All routes                                 |
| `SUPERUSER_IPS_WHITELIST_ID`                                                                                                                             | Answers 403 for a superuser request from an IP outside the superuser IP list.                         | Only when that list is set in the settings |
| `SECURITY_HEADERS_ID`                                                                                                                                    | Adds the default security headers.                                                                    | All routes                                 |
| `RATE_LIMIT_ID`                                                                                                                                          | Applies the rate limit rules from the settings.                                                       | All routes, unless rate limiting is off    |
| `BODY_LIMIT_ID`                                                                                                                                          | Rejects request bodies over 32 MB with 413.                                                           | All routes (not `/api/batch`)              |
| `SKIP_SUCCESS_ACTIVITY_LOG_ID`                                                                                                                           | Leaves successful requests out of the logs. Failed requests are still logged.                         | Only routes that add it, such as realtime  |
| `REQUIRE_AUTH_ID`, `REQUIRE_SUPERUSER_AUTH_ID`, `REQUIRE_SUPERUSER_OR_OWNER_AUTH_ID`, `REQUIRE_SAME_COLLECTION_CONTEXT_AUTH_ID`, `REQUIRE_GUEST_ONLY_ID` | Guards that reject the request unless the auth state matches.                                         | Only routes that add them                  |

The guards are the same helpers described in [Routes and middleware](#routes-and-middleware).

`unbind(...ids)` removes a middleware by ID. It works on the router, on a group and on a single route. Called on the router in `app.onServe`, it removes the middleware from every route. A middleware you add with `use` can have its own `id` and `priority`. Without a priority it runs after the built-in ones. Each built-in middleware that has a priority exports a matching `*_PRIORITY` constant (for example `CORS_PRIORITY`), so you can place your own before, after or instead of it.

This replaces the default CORS with an origin check that allows one site:

```ts
import { CORS_ID, CORS_PRIORITY } from "@heybejs/core";

export default (app) => {
  app.onServe((e) => {
    e.router.unbind(CORS_ID);
    e.router.use({
      id: "myCors",
      priority: CORS_PRIORITY,
      fn: (re) => {
        if (re.req.headers.get("origin") === "https://app.example.com") {
          re.responseHeaders.set(
            "access-control-allow-origin",
            "https://app.example.com",
          );
        }
        return re.next();
      },
    });
    return e.next();
  });
};
```

The built-in CORS is added just before `onServe` runs, so `onServe` is the place to remove it. This custom check does not answer preflight requests, so add that if your site sends non-simple requests. To change one route only, call `unbind` on it, for example `app.get("/api/my/ping", handler).unbind(ACTIVITY_LOGGER_ID)`.

## Console commands

```ts
export default (app) => {
  app.command("hello", () => console.log("hello"), {
    description: "Say hello",
  });
};
```

Run it with `heybe hello`.

## Server start

`app.onServe` runs when the server starts and exposes the router, which is where [dashboard extensions](/dashboard-extensions) are registered.

For scheduled work see [Cron and migrations](/cron-and-migrations).
