import { deleteSessions, type SessionRow } from "../../auth/sessions";
import type { Collection } from "../../collections/model";
import { ApiError } from "../errors";
import { requireAuth } from "../middlewares";
import type { RequestEvent, Router } from "../router";
import { findAuthCollection } from "./record-auth";

// Heybe only. A logout deletes the session row, which makes every token with that sid fail.

const NOT_FOUND = "The requested resource wasn't found.";

// Whose sessions the request may see: the caller's own, or any record's for a superuser.
function targetRecordId(e: RequestEvent, c: Collection): string {
  const auth = e.auth!;
  const requested = e.query.get("recordId") ?? "";
  if (requested !== "" && requested !== auth.record.id) {
    if (!auth.isSuperuser)
      throw new ApiError(403, "You are not allowed to perform this request.");
    return requested;
  }
  if (auth.collection.id !== c.id)
    throw new ApiError(
      403,
      `The request requires auth record from ${c.name} collection.`,
    );
  return auth.record.id as string;
}

function list(e: RequestEvent) {
  const c = findAuthCollection(e);
  const recordId = targetRecordId(e, c);
  const rows = e.app.db.query<SessionRow>(
    "SELECT id, recordRef, userAgent, ip, created, lastUsed FROM _hbSessions WHERE collectionRef = ? AND recordRef = ? ORDER BY lastUsed DESC",
    [c.id, recordId],
  );
  return e.json(
    200,
    rows.map((r) => ({
      id: r.id,
      collectionId: c.id,
      recordId: r.recordRef,
      userAgent: r.userAgent,
      ip: r.ip,
      created: r.created,
      lastUsed: r.lastUsed,
      current: r.id === e.auth!.sessionId,
    })),
  );
}

async function logout(e: RequestEvent) {
  const c = findAuthCollection(e);
  const auth = e.auth!;
  if (auth.collection.id !== c.id)
    throw new ApiError(
      403,
      `The request requires auth record from ${c.name} collection.`,
    );
  // a token without a session cannot be revoked, only the client forgets it
  if (auth.sessionId)
    await deleteSessions(e.app, "id = ? AND collectionRef = ?", [
      auth.sessionId,
      c.id,
    ]);
  return e.noContent(204);
}

async function logoutAll(e: RequestEvent) {
  const c = findAuthCollection(e);
  const recordId = targetRecordId(e, c);
  await deleteSessions(e.app, "collectionRef = ? AND recordRef = ?", [
    c.id,
    recordId,
  ]);
  return e.noContent(204);
}

async function revoke(e: RequestEvent) {
  const c = findAuthCollection(e);
  const auth = e.auth!;
  const id = e.params.id!;
  const row = e.app.db.get<{ recordRef: string }>(
    "SELECT recordRef FROM _hbSessions WHERE id = ? AND collectionRef = ?",
    [id, c.id],
  );
  // someone else's session looks like a missing one
  const owner =
    auth.collection.id === c.id && row?.recordRef === auth.record.id;
  if (!row || !(auth.isSuperuser || owner)) throw new ApiError(404, NOT_FOUND);
  await deleteSessions(e.app, "id = ?", [id]);
  return e.noContent(204);
}

export function registerSessionRoutes(router: Router): void {
  const base = "/api/collections/{collection}";
  const authed = requireAuth();
  router.route("GET", `${base}/sessions`, list, authed);
  router.route("DELETE", `${base}/sessions/{id}`, revoke, authed);
  router.route("POST", `${base}/logout`, logout, authed);
  router.route("POST", `${base}/logout-all`, logoutAll, authed);
}
