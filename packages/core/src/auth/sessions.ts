import type { App } from "../app";
import type { Collection } from "../collections/model";
import { internalRecords } from "../records/internal";
import { formatDate } from "../util";

export type SessionRow = {
  id: string;
  collectionRef: string;
  recordRef: string;
  userAgent: string;
  ip: string;
  created: string;
  lastUsed: string;
};

// lastUsed is written at most this often, so a busy client does not cause a write per request
const TOUCH_INTERVAL_MS = 60_000;
// a record keeps this many sessions; the least recently used ones go first
const MAX_PER_RECORD = 50;
const MAX_USER_AGENT = 200;

const touching = new Set<string>();

const parseTime = (value: string) => Date.parse(value.replace(" ", "T"));

export function findSession(
  app: App,
  id: string,
): Pick<SessionRow, "collectionRef" | "recordRef" | "lastUsed"> | null {
  return app.db.get(
    "SELECT collectionRef, recordRef, lastUsed FROM _hbSessions WHERE id = ?",
    [id],
  );
}

// Called on every authenticated request, so it never blocks and a failure only gets logged.
export function touchSession(app: App, id: string, lastUsed: string): void {
  const now = app.now();
  if (now.getTime() - parseTime(lastUsed) < TOUCH_INTERVAL_MS) return;
  if (touching.has(id)) return;
  touching.add(id);
  app.db
    .write(() =>
      app.db.run("UPDATE _hbSessions SET lastUsed = ? WHERE id = ?", [
        formatDate(now),
        id,
      ]),
    )
    .catch((error) =>
      app.logger.warn("Failed to update the session last used time", { error }),
    )
    .finally(() => touching.delete(id));
}

export async function createSession(
  app: App,
  c: Collection,
  recordId: string,
  id: string,
  ip: string,
  userAgent: string,
): Promise<void> {
  await app.db.write(async () => {
    const sessions = internalRecords(app, "_hbSessions");
    await sessions.create({
      id,
      collectionRef: c.id,
      recordRef: recordId,
      userAgent: userAgent.slice(0, MAX_USER_AGENT),
      ip,
      lastUsed: formatDate(app.now()),
    });
    const extra = app.db.query<{ id: string }>(
      "SELECT id FROM _hbSessions WHERE collectionRef = ? AND recordRef = ? ORDER BY lastUsed DESC LIMIT -1 OFFSET ?",
      [c.id, recordId, MAX_PER_RECORD],
    );
    for (const row of extra) await sessions.deleteWhere("id = ?", [row.id]);
  });
}

// False when the session is gone (logged out meanwhile), so a refresh cannot bring it back.
export async function renewSession(app: App, id: string): Promise<boolean> {
  const { changes } = await app.db.write(() =>
    app.db.run("UPDATE _hbSessions SET lastUsed = ? WHERE id = ?", [
      formatDate(app.now()),
      id,
    ]),
  );
  return changes > 0;
}

export function deleteSessions(
  app: App,
  where: string,
  params: unknown[],
): Promise<void> {
  return internalRecords(app, "_hbSessions").deleteWhere(where, params);
}

// A session whose last use is older than the token duration has no valid token left.
export async function deleteExpiredSessions(app: App): Promise<void> {
  for (const c of app.collections.all()) {
    if (c.type !== "auth") continue;
    const { duration } = c.authToken as { duration: number };
    const oldest = new Date(app.now().getTime() - duration * 1000);
    await deleteSessions(app, "collectionRef = ? AND lastUsed < ?", [
      c.id,
      formatDate(oldest),
    ]);
  }
}
