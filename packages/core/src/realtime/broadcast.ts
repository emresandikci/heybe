import { toAst } from "@heybejs/query";
import type { App } from "../app";
import type { Collection } from "../collections/model";
import type { RequestInfo } from "../filter/compile";
import { parseFilter } from "../filter/parse";
import { logUnexpected } from "../http/errors";
import type { AuthState } from "../http/router";
import {
  checkClientFilterFields,
  enrichExpanded,
  triggerEnrich,
} from "../http/routes/records";
import { expandModels } from "../records/expand";
import { internalRecords } from "../records/internal";
import { RecordModel } from "../records/model";
import { isSuperuser } from "../records/read";
import { matchesRecord } from "../records/rules";
import { pickFields } from "../records/serialize";
import { valuesOf } from "../records/service";
import type { Client, Message } from "./broker";

// Port of the record broadcasts and client auth hooks of PB apis/realtime.go.

export const AUTH_KEY = "auth";
export const IP_KEY = "hbRealtimeClientIP";

type Action = "create" | "update" | "delete";

export const clientAuth = (client: Client): AuthState | null =>
  (client.get(AUTH_KEY) as AuthState | null | undefined) ?? null;

export const isSameAuth = (a: AuthState | null, b: AuthState | null) =>
  a === null
    ? b === null
    : b !== null &&
      a.record.id === b.record.id &&
      a.collection.id === b.collection.id;

// PB realtimeCanAccessRecord: the rule (null is superuser only), then the subscription filter.
function canAccess(
  app: App,
  c: Collection,
  id: string,
  rule: string | null,
  info: RequestInfo,
): boolean {
  try {
    if (!isSuperuser(info)) {
      if (rule === null) return false;
      if (rule !== "" && !matchesRecord(app, c, id, parseFilter(rule), info))
        return false;
    }
    const filter = info.query.filter ?? "";
    if (filter === "") return true;
    checkClientFilterFields(info);
    const expr = parseFilter(filter);
    const byId = toAst({ id })!;
    const { items } = internalRecords(app, c.name).query({
      filter: expr ? { kind: "and", items: [byId, expr] } : byId,
      perPage: 1,
      skipTotal: true,
      request: info,
      raw: true,
    });
    return items.length > 0;
  } catch {
    return false;
  }
}

// canAccess, run against the committed data for the messages built before a write
type Access = (
  c: Collection,
  id: string,
  rule: string | null,
  info: RequestInfo,
) => boolean;

const committedAccess =
  (app: App): Access =>
  (...args) =>
    app.db.committed(() => canAccess(app, ...args));

async function message(
  app: App,
  access: Access,
  record: RecordModel,
  action: Action,
  topic: string,
  info: RequestInfo,
  auth: AuthState | null,
): Promise<Message | null> {
  const c = record.collection;
  const clean = new RecordModel(c, valuesOf(record), false);
  if (isSuperuser(info)) clean.unhide(...c.fields.map((f) => f.name));
  try {
    await triggerEnrich(app, info, [clean], async () => {
      const expand = info.query.expand ?? "";
      if (expand !== "")
        await expandModels(
          app,
          c,
          [clean],
          expand.split(","),
          info,
          (rc, rs, r) => enrichExpanded(app, rc, rs, r),
        );
      if (
        c.type === "auth" &&
        ((auth?.record.id === clean.id && auth.collection.id === c.id) ||
          access(c, clean.id, c.manageRule as string | null, info))
      )
        clean.ignoreEmailVisibility(true);
    });
  } catch {
    return null;
  }
  let json = clean.toJSON();
  const fields = info.query.fields ?? "";
  if (fields !== "")
    try {
      json = pickFields(json, fields);
    } catch {}
  return { name: topic, data: JSON.stringify({ record: json, action }) };
}

interface Target {
  client: Client;
  topic: string;
  rule: string | null;
  info: RequestInfo;
  auth: AuthState | null;
}

// every subscription of every client that points at the record, with the rule that guards it
function targetsOf(app: App, record: RecordModel): Target[] {
  const c = record.collection;
  const id = record.id;
  const topics: [string, string | null][] = [
    [`${c.name}/${id}?`, c.viewRule],
    [`${c.id}/${id}?`, c.viewRule],
    [`${c.name}/*?`, c.listRule],
    [`${c.id}/*?`, c.listRule],
    [`${c.name}?`, c.listRule],
    [`${c.id}?`, c.listRule],
  ];
  const targets: Target[] = [];
  for (const client of app.realtime.clients()) {
    const auth = clientAuth(client);
    for (const [prefix, rule] of topics)
      for (const [topic, options] of client.subscriptions(prefix))
        targets.push({
          client,
          topic,
          rule,
          auth,
          info: {
            auth: auth?.record ?? null,
            authCollection: auth?.collection.name ?? null,
            body: {},
            query: options.query,
            headers: options.headers,
            method: "GET",
            context: "realtime",
          },
        });
  }
  return targets;
}

const canSee = (access: Access, record: RecordModel, t: Target) =>
  access(record.collection, record.id, t.rule, t.info);

const messageFor = (
  app: App,
  access: Access,
  record: RecordModel,
  action: Action,
  t: Target,
) => message(app, access, record, action, t.topic, t.info, t.auth);

// PB realtimeBroadcastRecord: one message per matching subscription the client may read
async function broadcastRecord(
  app: App,
  action: Action,
  record: RecordModel,
): Promise<void> {
  const access: Access = (...args) => canAccess(app, ...args);
  for (const t of targetsOf(app, record)) {
    if (!canSee(access, record, t)) continue;
    const m = await messageFor(app, access, record, action, t);
    if (m) t.client.send(m);
  }
}

async function logged<T>(fn: () => Promise<T> | T, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    logUnexpected(err);
    return fallback;
  }
}

// the subscriptions that may read the record in the committed data
function readers(app: App, record: RecordModel): Target[] {
  const access = committedAccess(app);
  return targetsOf(app, record).filter((t) => canSee(access, record, t));
}

async function deleteMessages(app: App, record: RecordModel) {
  const access = committedAccess(app);
  const out: [Client, Message][] = [];
  for (const t of readers(app, record)) {
    const m = await messageFor(app, access, record, "delete", t);
    if (m) out.push([t.client, m]);
  }
  return out;
}

// A subscriber that could read the record before an update and cannot now gets a delete built
// from the old record, or its screen keeps showing it until a reload.
async function sendHidden(app: App, before: RecordModel, seen: Target[]) {
  const access: Access = (...args) => canAccess(app, ...args);
  for (const t of seen) {
    if (!t.client.hasSubscription(t.topic) || canSee(access, before, t))
      continue;
    const m = await messageFor(app, access, before, "delete", t);
    if (m) t.client.send(m);
  }
}

// Runs `after` once the write committed: right away outside a transaction, else when it ends.
// A rollback drops it.
async function afterCommit(app: App, after: () => Promise<void>) {
  let done: Promise<void> | undefined;
  app.db.onComplete((err) => {
    if (err === null) done = logged(after, undefined);
  });
  await done;
}

function eachAuthClient(
  app: App,
  match: (auth: AuthState) => boolean,
  fn: (client: Client, auth: AuthState) => void,
): void {
  for (const client of app.realtime.clients()) {
    const auth = clientAuth(client);
    if (auth && match(auth)) fn(client, auth);
  }
}

const secret = (c: Collection) =>
  (c.authToken as { secret?: string } | undefined)?.secret;

export function registerRealtimeHooks(app: App): void {
  const h = app.hooks;
  const late = { priority: -99 };
  const unsetByCollection = (a: App, name: string) =>
    eachAuthClient(
      a,
      (auth) => auth.collection.name === name,
      (client) => client.unset(AUTH_KEY),
    );

  h.onCollectionUpdate.bind(async (e) => {
    if (e.collection.type !== "auth") return e.next();
    const cached = e.app.collections.find(e.collection.id);
    await e.next();
    if (cached && secret(cached) !== secret(e.collection))
      unsetByCollection(e.app, e.collection.name);
  }, late);

  h.onCollectionAfterDeleteSuccess.bind((e) => {
    if (e.collection.type === "auth")
      unsetByCollection(e.app, e.collection.name);
    return e.next();
  }, late);

  h.onModelAfterUpdateSuccess.bind((e) => {
    const r = e.model;
    if (r instanceof RecordModel && r.collection.type === "auth")
      eachAuthClient(
        e.app,
        (auth) =>
          auth.record.id === r.id && auth.collection.name === r.collection.name,
        (client, auth) => {
          if (auth.record.tokenKey !== r.get("tokenKey"))
            client.unset(AUTH_KEY);
          else
            client.set(AUTH_KEY, {
              ...auth,
              record: valuesOf(r),
              collection: r.collection,
            });
        },
      );
    return e.next();
  }, late);

  // a revoked session ends the realtime auth of the clients that used its token
  h.onModelAfterDeleteSuccess.bind((e) => {
    const r = e.model;
    if (r instanceof RecordModel && r.collection.name === "_hbSessions")
      eachAuthClient(
        e.app,
        (auth) => auth.sessionId === r.id,
        (client) => client.unset(AUTH_KEY),
      );
    return e.next();
  }, late);

  h.onModelAfterDeleteSuccess.bind((e) => {
    const r = e.model;
    if (r instanceof RecordModel && r.collection.type === "auth")
      eachAuthClient(
        e.app,
        (auth) =>
          auth.record.id === r.id && auth.collection.name === r.collection.name,
        (client) => client.unset(AUTH_KEY),
      );
    return e.next();
  }, late);

  h.onModelAfterCreateSuccess.bind(async (e) => {
    if (e.model instanceof RecordModel)
      await logged(
        () => broadcastRecord(e.app, "create", e.model as RecordModel),
        undefined,
      );
    return e.next();
  }, late);

  h.onModelAfterUpdateSuccess.bind(async (e) => {
    if (e.model instanceof RecordModel)
      await logged(
        () => broadcastRecord(e.app, "update", e.model as RecordModel),
        undefined,
      );
    return e.next();
  }, late);

  // Both hooks look at who can read the record before the write, with the committed data.
  // They run innermost so the other hooks have changed the record already.
  h.onModelUpdate.bind(
    async (e) => {
      const r = e.model;
      if (!(r instanceof RecordModel)) return e.next();
      const before = r.original();
      // a record created and updated through one object has no original to show
      const seen =
        before.id === r.id
          ? await logged(() => readers(e.app, before), [])
          : [];
      await e.next();
      if (seen.length > 0)
        await afterCommit(e.app, () => sendHidden(e.app, before, seen));
    },
    { priority: 99 },
  );

  h.onModelDelete.bind(
    async (e) => {
      const r = e.model;
      if (!(r instanceof RecordModel)) return e.next();
      const messages = await logged(() => deleteMessages(e.app, r), []);
      await e.next();
      await afterCommit(e.app, async () => {
        for (const [client, m] of messages) client.send(m);
      });
    },
    { priority: 99 },
  );
}
