# Heybe blog example

A blog with an author panel and a public reader side. The backend is Heybe, the frontend is Vite, React, TanStack Router, Query and Form, Tailwind and `@heybejs/ui`.

## What it shows

| Feature                            | Where                                   | Docs                                                                                                                                                        |
| ---------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Collections, API rules, seed data  | `hb_migrations/`                        | [Collections and rules](https://emresandikci.github.io/heybe/collections-and-rules), [Migrations](https://emresandikci.github.io/heybe/cron-and-migrations) |
| Record hooks (slug, `publishedAt`) | `hb_hooks/posts.ts`                     | [Hooks and routes](https://emresandikci.github.io/heybe/hooks-and-routes)                                                                                   |
| Sign up, sign in, password reset   | `src/routes/auth/`                      | [Client](https://emresandikci.github.io/heybe/client)                                                                                                       |
| Typed queries, filters, pagination | `src/routes/dashboard/posts/index.tsx`  | [Queries](https://emresandikci.github.io/heybe/queries)                                                                                                     |
| File upload, image thumbnails      | `src/components/dashboard/PostForm.tsx` | [Files](https://emresandikci.github.io/heybe/files)                                                                                                         |
| Realtime comments                  | `src/routes/posts/$slug.tsx`            | [Realtime](https://emresandikci.github.io/heybe/realtime)                                                                                                   |
| Generated types                    | `hb-env.d.ts` (`pnpm typegen`)          | [Client](https://emresandikci.github.io/heybe/client)                                                                                                       |

Authors manage posts, categories, comments and their profile under `/dashboard`. Readers browse published posts and comment when signed in. When a post goes back to draft, its comments are hidden from everyone but the author, and an open post page shows that the post is no longer published.

## Run it

From the repository root:

```bash
pnpm install
pnpm --filter @heybejs/example-blog dev
```

This starts the Heybe server on http://127.0.0.1:8090 and the app on http://localhost:5173. The migrations create the collections and seed the data on the first start. The seed creates app users only, no superuser: to open the dashboard, use the setup link Heybe prints in the `dev` output, or run `pnpm --filter @heybejs/example-blog exec heybe superuser upsert admin@example.com 'a-long-password' --dir hb_data`.

Demo logins:

- Author: `demo@example.com` / `demo-password-123`
- Reader: `reader@example.com` / `reader-password-123`

Sign-up works without mail, but verification and password reset emails need an SMTP server. Configure one in the dashboard (Settings, Mail) at http://127.0.0.1:8090/_/. The `/auth/verify` and `/auth/reset-password` pages read the token from the link in those emails, which by default points to the dashboard.

To point the app at another server, set `VITE_HEYBE_URL`.

## Using it outside this repository

Copy `examples/blog`, replace each `workspace:*` dependency with the npm version of that package, and drop the `@heybejs/core` dev dependency if you run Heybe another way. Install the server with any option in [Getting started](https://emresandikci.github.io/heybe/getting-started) (install script, `bunx`, release binary or Docker), then run `heybe serve --dir hb_data` next to `hb_migrations` and `hb_hooks`.
