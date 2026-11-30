import type { App } from "../app";
import { ServeEvent } from "../hooks/events";
import { type TlsCert, wwwRedirect } from "./autocert";
import { ApiError, errorResponse } from "./errors";
import {
  DEFAULT_MAX_BODY_SIZE,
  activityLogger,
  bodyLimit,
  cors,
  loadAuthToken,
  panicRecover,
  securityHeaders,
  superuserIPsWhitelist,
} from "./middlewares";
import { rateLimit } from "./rate-limit";
import { registerDashboard } from "./static";
import { type Mux, Router, createEvent } from "./router";
import { registerBackupRoutes } from "./routes/backups";
import { registerBatchRoutes } from "./routes/batch";
import { registerCollectionRoutes } from "./routes/collections";
import { registerCronRoutes } from "./routes/crons";
import { registerFileRoutes } from "./routes/files";
import { registerHealthRoutes } from "./routes/health";
import { registerLogsRoutes } from "./routes/logs";
import { registerRealtimeRoutes } from "./routes/realtime";
import { registerRecordAuthRoutes } from "./routes/record-auth";
import { registerRecordAuthFlowRoutes } from "./routes/record-auth-flows";
import { registerRecordAuthOAuth2Routes } from "./routes/record-auth-oauth2";
import { registerSessionRoutes } from "./routes/sessions";
import { registerRecordRoutes } from "./routes/records";
import { registerSettingsRoutes } from "./routes/settings";
import { registerSqlRoutes } from "./routes/sql";

const SHUTDOWN_TIMEOUT = 1000;

// `--http` value: "host:port", ":port" (all interfaces), "[ipv6]:port" or a bare port on 127.0.0.1.
export function parseHttpAddr(
  addr: string,
  flag = "http",
): { host: string; port: number } {
  const match = /^(?:(\[[^\]]*\]|[^:]*):)?(\d{1,5})$/.exec(addr);
  const port = Number(match?.[2]);
  if (!match || port > 65535)
    throw new Error(
      `Invalid --${flag} address "${addr}": expected host:port, :port or a port`,
    );
  const host = match[1];
  if (host === undefined) return { host: "127.0.0.1", port };
  if (host === "") return { host: "0.0.0.0", port };
  return { host: host.replace(/^\[(.*)\]$/, "$1"), port };
}

// Port of PB apis.NewRouter.
export function createRouter(): Router {
  const router = new Router();
  router.use(
    activityLogger(),
    panicRecover(),
    loadAuthToken(),
    superuserIPsWhitelist(),
    securityHeaders(),
    rateLimit(),
    bodyLimit(DEFAULT_MAX_BODY_SIZE),
  );
  registerHealthRoutes(router);
  registerCronRoutes(router);
  registerRealtimeRoutes(router);
  registerRecordAuthRoutes(router);
  registerRecordAuthFlowRoutes(router);
  registerRecordAuthOAuth2Routes(router);
  registerSessionRoutes(router);
  registerCollectionRoutes(router);
  registerRecordRoutes(router);
  registerFileRoutes(router);
  registerBatchRoutes(router);
  registerSettingsRoutes(router);
  registerLogsRoutes(router);
  registerSqlRoutes(router);
  registerBackupRoutes(router);
  return router;
}

export function serveOptions(opts: {
  host: string;
  port: number;
  tls?: TlsCert;
  fetch: (req: Request, server: Bun.Server<unknown>) => Promise<Response>;
}) {
  return {
    hostname: opts.host,
    port: opts.port,
    idleTimeout: 0,
    maxRequestBodySize: 2 ** 32 - 1,
    tls: opts.tls,
    fetch: opts.fetch,
  };
}

export interface ServeHandle {
  url: string;
  stop(): Promise<void>;
  setCertificate(tls: TlsCert): Promise<void>;
}

async function handle(
  app: App,
  mux: Mux,
  req: Request,
  server: Bun.Server<unknown>,
): Promise<Response> {
  const remoteIp = server.requestIP(req)?.address ?? "";
  const url = new URL(req.url);
  const found = mux.match(req.method, url.pathname)!;
  const e = createEvent(app, req, found.params, remoteIp, found.pattern, url);
  let res: Response;
  try {
    res = await found.run(e);
  } catch (err) {
    res = e.response ?? errorResponse(err);
  }
  return withHeaders(res, e.responseHeaders);
}

// Middleware headers were set before the response in PB: they stay unless the response sets the
// same key, a middleware Content-Type wins (PB setResponseHeaderIfEmpty) and Vary values add up.
// The response is changed in place; one with immutable headers is copied first. A hook can return
// the same Response object again, so the values a merge replaced are kept and a later merge
// starts a copy from them.
const replaced = new WeakMap<Response, [string, string | null][]>();

export function withHeaders(res: Response, headers: Headers): Response {
  if (headers.keys().next().done) return res;
  const before = replaced.get(res);
  if (!before) {
    try {
      replaced.set(res, merge(res.headers, headers));
      return res;
    } catch {}
  }
  const out = new Response(res.body, res);
  for (const [k, v] of before ?? [])
    if (v === null) out.headers.delete(k);
    else out.headers.set(k, v);
  merge(out.headers, headers);
  return out;
}

function merge(target: Headers, headers: Headers) {
  const before: [string, string | null][] = [];
  for (const [k, v] of headers) {
    const own = target.get(k);
    if (k === "vary") target.set(k, own ? `${v}, ${own}` : v);
    else if (k === "content-type" || own === null) target.set(k, v);
    else continue;
    before.push([k, own]);
  }
  return before;
}

// Port of PB apis.Serve: onServe can change the router, its final action starts the server.
export async function serve(
  app: App,
  opts: {
    host: string;
    port: number;
    origins?: string[];
    router?: Router;
    tls?: TlsCert;
    wwwRedirects?: string[];
  },
): Promise<ServeHandle> {
  const router = opts.router ?? app.router;
  router.use(cors(opts.origins?.length ? opts.origins : ["*"]));
  if (opts.wwwRedirects?.length) router.use(wwwRedirect(opts.wwwRedirects));
  registerDashboard(app, router);
  const event = ServeEvent.of({ app, router, server: null, uiExtensions: [] });
  let fetch: (req: Request, server: Bun.Server<unknown>) => Promise<Response>;
  await app.hooks.onServe.trigger(event, (e) => {
    if (!e.router.hasRoute("GET", "/{path...}"))
      e.router.get("/{path...}", () => {
        throw new ApiError(404, "File not found");
      });
    const mux = e.router.build();
    fetch = (req, server) => handle(app, mux, req, server);
    e.server = Bun.serve(
      serveOptions({ host: opts.host, port: opts.port, tls: opts.tls, fetch }),
    );
  });
  if (!event.server)
    throw new Error(
      "The OnServe listener was not initialized. Did you forget to call the ServeEvent.next() method?",
    );
  let server = event.server;
  const port = server.port!;
  // like Go's Server.Shutdown: in-flight requests get up to 1 s, then the rest are closed
  const shutdown = async (s: Bun.Server<unknown>) => {
    let timer: unknown;
    const timeout = new Promise<void>((resolve) => {
      timer = app.timers.setTimeout(resolve, SHUTDOWN_TIMEOUT);
    });
    await Promise.race([s.stop(false), timeout]);
    app.timers.clearTimeout(timer);
    await s.stop(true);
  };
  let tls = opts.tls;
  let stopped = false;
  let swap = Promise.resolve();
  // Bun has no per-handshake certificate callback: the listener restarts with the new one,
  // or with the old one when the new one is rejected
  const swapCertificate = async (next: TlsCert) => {
    if (stopped) return;
    await shutdown(server);
    const listen = (t?: TlsCert) =>
      Bun.serve(serveOptions({ host: opts.host, port, tls: t, fetch }));
    try {
      server = listen(next);
      tls = next;
    } catch (err) {
      server = listen(tls);
      throw err;
    } finally {
      event.server = server;
    }
  };
  return {
    url: `${opts.tls ? "https" : "http"}://${opts.host}:${port}`,
    stop: async () => {
      stopped = true;
      await swap;
      await shutdown(server);
    },
    setCertificate: (next) => {
      const done = swap.then(() => swapCertificate(next));
      swap = done.catch(() => {});
      return done;
    },
  };
}
