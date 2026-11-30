import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import type { Db } from "../db";
import { tempDb } from "../test-db";
import { ValidationError } from "../util";
import { CollectionStore } from "./store";
import { collectionId } from "./model";

const now = () => new Date("2026-01-01T00:00:00Z");

let db: Db;
let store: CollectionStore;

const columns = (table: string) =>
  db
    .query<{ name: string }>(`PRAGMA table_info(\`${table}\`)`)
    .map((c) => c.name);

const text = (name: string) => ({ name, type: "text" as const });
const autodate = (name: string, onUpdate: boolean) => ({
  name,
  type: "autodate" as const,
  onCreate: true,
  onUpdate,
});
const postFields = [
  text("title"),
  autodate("created", false),
  autodate("updated", true),
] as any;

async function validationData(write: Promise<unknown>): Promise<any> {
  try {
    await write;
  } catch (e) {
    expect(e).toBeInstanceOf(ValidationError);
    return (e as ValidationError).data;
  }
  throw new Error("expected a ValidationError");
}

beforeEach(() => {
  db = tempDb();
  store = new CollectionStore(db, now);
});

afterEach(() => db.close());

describe("collectionId", () => {
  test("matches PocketBase", () => {
    expect(collectionId("base", "posts")).toBe("hbc_1125843985");
    expect(collectionId("auth", "_superusers")).toBe("hbc_3142635823");
  });
});

describe("bootstrap", () => {
  test("creates the _superusers system collection", () => {
    const su = store.find("_superusers");
    expect(su?.system).toBe(true);
    expect(su?.type).toBe("auth");
    expect(su?.id).toBe("hbc_3142635823");
    expect(columns("_superusers")).toEqual([
      "id",
      "password",
      "tokenKey",
      "email",
      "emailVisibility",
      "verified",
      "created",
      "updated",
    ]);
  });

  test("creates the same system collections and users as a fresh PocketBase", () => {
    expect(store.all().map((c) => c.name)).toEqual([
      "_mfas",
      "_otps",
      "_externalAuths",
      "_authOrigins",
      "_hbSessions",
      "_superusers",
      "users",
    ]);
    expect(store.find("users")?.id).toBe("_hb_users_auth_");
  });

  test("adds the sessions collection to a data directory that lacks it", () => {
    db.tx(() => {
      db.run("DROP TABLE _hbSessions");
      db.run("DELETE FROM _collections WHERE name = '_hbSessions'");
    });
    const reopened = new CollectionStore(db, now);
    expect(reopened.find("_hbSessions")?.system).toBe(true);
  });

  test("is idempotent", () => {
    new CollectionStore(db, now);
    expect(store.all().filter((c) => c.name === "_superusers")).toHaveLength(1);
  });
});

describe("save", () => {
  test("creates the table with id, fields, created, updated", async () => {
    const c = await store.save({ name: "posts", fields: postFields });
    expect(c.id).toBe("hbc_1125843985");
    expect(c.created).toBe("2026-01-01 00:00:00.000Z");
    expect(columns("posts")).toEqual(["id", "title", "created", "updated"]);
    expect(store.find("posts")).toEqual(c);
    expect(store.find(c.id)).toEqual(c);
  });

  test("a collection with only a title field gets no created and updated columns", async () => {
    await store.save({ name: "posts", fields: [text("title")] as any });
    expect(columns("posts")).toEqual(["id", "title"]);
  });

  test("adds and drops columns", async () => {
    const c = await store.save({ name: "posts", fields: postFields });
    const withBody = await store.save({
      id: c.id,
      name: "posts",
      fields: [...c.fields, text("body")] as any,
    });
    expect(columns("posts")).toContain("body");
    await store.save({
      id: c.id,
      name: "posts",
      fields: withBody.fields.filter((f) => f.name !== "title"),
    });
    expect(columns("posts")).toEqual(["id", "created", "updated", "body"]);
  });

  test("renaming a field keeps row data", async () => {
    const c = await store.save({ name: "posts", fields: postFields });
    db.tx(() => db.run("INSERT INTO posts (id, title) VALUES ('a', 'hello')"));
    await store.save({
      id: c.id,
      name: "posts",
      fields: c.fields.map((f) =>
        f.name === "title" ? { ...f, name: "heading" } : f,
      ),
    });
    expect(columns("posts")).toContain("heading");
    expect(db.get("SELECT heading FROM posts")).toEqual({ heading: "hello" });
  });

  test("swapping two field names keeps row data", async () => {
    const c = await store.save({
      name: "posts",
      fields: [text("a"), text("b")] as any,
    });
    db.tx(() => db.run("INSERT INTO posts (id, a, b) VALUES ('x', '1', '2')"));
    await store.save({
      id: c.id,
      name: "posts",
      fields: c.fields.map((f) =>
        f.name === "a"
          ? { ...f, name: "b" }
          : f.name === "b"
            ? { ...f, name: "a" }
            : f,
      ),
    });
    expect(db.get("SELECT a, b FROM posts")).toEqual({ a: "2", b: "1" });
  });

  test("renaming the collection renames the table and keeps rows and indexes", async () => {
    const c = await store.save({
      name: "posts",
      fields: postFields,
      indexes: ["CREATE INDEX `idx_title` ON `posts` (`title`)"],
    });
    db.tx(() => db.run("INSERT INTO posts (id, title) VALUES ('a', 'hello')"));
    const renamed = await store.save({ id: c.id, name: "articles" });
    expect(db.get("SELECT title FROM articles")).toEqual({ title: "hello" });
    expect(
      db.get("SELECT 1 FROM sqlite_master WHERE name = 'posts'"),
    ).toBeNull();
    expect(renamed.indexes).toEqual([
      "CREATE INDEX `idx_title` ON `articles` (`title`)",
    ]);
    expect(
      db.get<{ tbl_name: string }>(
        "SELECT tbl_name FROM sqlite_master WHERE name = 'idx_title'",
      )?.tbl_name,
    ).toBe("articles");
  });

  test("auth collection gets the system fields and unique indexes", async () => {
    const c = await store.save({ name: "members", type: "auth" });
    expect(c.fields.filter((f) => f.system).map((f) => f.name)).toEqual([
      "id",
      "password",
      "tokenKey",
      "email",
      "emailVisibility",
      "verified",
    ]);
    expect(c.indexes).toEqual([
      `CREATE UNIQUE INDEX \`idx_tokenKey_${c.id}\` ON \`members\` (\`tokenKey\`)`,
      `CREATE UNIQUE INDEX \`idx_email_${c.id}\` ON \`members\` (\`email\`) WHERE \`email\` != ''`,
    ]);
    expect(columns("members")).toContain("tokenKey");
    expect((c.passwordAuth as any).identityFields).toEqual(["email"]);
    expect(c.authRule).toBe("");
  });

  test("duplicate collection name throws with the name path", async () => {
    await store.save({ name: "posts" });
    const data = await validationData(store.save({ name: "Posts" }));
    expect(data.name.code).toBe("validation_collection_name_exists");
  });

  test("invalid field name throws with the field path", async () => {
    const data = await validationData(
      store.save({
        name: "posts",
        fields: [text("ok"), text("bad name")] as any,
      }),
    );
    expect(data.fields["2"].name.code).toBe("validation_match_invalid");
  });

  test("duplicate field name throws", async () => {
    const data = await validationData(
      store.save({ name: "posts", fields: [text("a"), text("A")] as any }),
    );
    expect(data.fields["2"].name.code).toBe("validation_duplicated_field_name");
  });

  test("invalid rule throws", async () => {
    const data = await validationData(
      store.save({ name: "posts", listRule: "title =" }),
    );
    expect(data.listRule.code).toBe("validation_invalid_rule");
  });

  test("invalid collection name throws", async () => {
    expect(
      (await validationData(store.save({ name: "bad-name" }))).name.code,
    ).toBe("validation_match_invalid");
  });

  test("system collection cannot be renamed or lose system fields", async () => {
    const su = store.find("_superusers")!;
    expect(
      (await validationData(store.save({ id: su.id, name: "admins" }))).name
        .code,
    ).toBe("validation_collection_system_name_change");
    const data = await validationData(
      store.save({
        id: su.id,
        name: su.name,
        fields: su.fields.filter((f) => f.name !== "created"),
      }),
    );
    expect(data.fields.code).toBe("validation_system_field_change");
  });

  test("type cannot change", async () => {
    const c = await store.save({ name: "posts" });
    expect(
      (
        await validationData(
          store.save({ id: c.id, name: "posts", type: "auth" }),
        )
      ).type.code,
    ).toBe("validation_collection_type_change");
  });

  test("failed save leaves the db untouched", async () => {
    const c = await store.save({ name: "posts", fields: postFields });
    await expect(
      store.save({
        id: c.id,
        name: "posts",
        indexes: ["CREATE INDEX `i` ON `posts` (`nope`)"],
      }),
    ).rejects.toThrow();
    expect(store.find("posts")).toEqual(c);
    expect(columns("posts")).toEqual(["id", "title", "created", "updated"]);
  });
});

describe("delete and truncate", () => {
  test("delete drops the table and the row", async () => {
    await store.save({ name: "posts" });
    await store.delete("posts");
    expect(store.find("posts")).toBeNull();
    expect(
      db.get("SELECT 1 FROM sqlite_master WHERE name = 'posts'"),
    ).toBeNull();
  });

  test("delete on a system collection throws", async () => {
    await expect(store.delete("_superusers")).rejects.toThrow(
      "[_superusers] system collections cannot be deleted",
    );
    expect(store.find("_superusers")).not.toBeNull();
  });
});

describe("validation parity with PocketBase", () => {
  test("a rule is parsed and resolved against the collection fields", async () => {
    const rule = async (listRule: string) =>
      (
        await validationData(
          store.save({
            name: "posts",
            fields: [text("title")] as any,
            listRule,
          }),
        )
      ).listRule?.message;
    expect(await rule("title =")).toBe(
      "Invalid rule. Raw error: invalid or incomplete filter expression.",
    );
    expect(await rule("nope = 1")).toBe(
      'Invalid rule. Raw error: invalid left operand "nope" - unknown field "nope".',
    );
    await store.save({
      name: "ok",
      fields: [text("title")] as any,
      listRule: "title != ''",
    });
  });

  test("create with an existing id is a validation error, not an update", async () => {
    await store.save({ name: "posts", id: "customid1234567" });
    const data = await validationData(
      store.save({ name: "other", id: "customid1234567" }, true),
    );
    expect(data.id.code).toBe("validation_invalid_or_existing_id");
  });

  test("the superusers collection keeps password auth on and OAuth2 off", async () => {
    const su = store.find("_superusers")!;
    await store.save({
      ...su,
      passwordAuth: { enabled: false, identityFields: ["email"] },
      oauth2: { ...(su.oauth2 as object), enabled: false, providers: [] },
    } as any);
    expect((store.find("_superusers")!.passwordAuth as any).enabled).toBe(true);
  });

  test("an autogenerate pattern that breaks the field limits is rejected", async () => {
    const data = await validationData(
      store.save({
        name: "posts",
        fields: [
          {
            name: "code",
            type: "text",
            max: 5,
            autogeneratePattern: "[a-z]{10}",
          },
        ] as any,
      }),
    );
    expect(data.fields[1].autogeneratePattern.code).toBe(
      "validation_invalid_autogenerate_pattern_value",
    );
  });

  test("a system field with the wrong type is replaced", async () => {
    const c = await store.save({
      name: "people",
      type: "auth",
      fields: [text("email")] as any,
    });
    expect(c.fields.find((f) => f.name === "email")?.type).toBe("email");
  });
});

describe("findCached", () => {
  test("returns the same object until _collections changes", async () => {
    await store.save({ name: "posts", fields: postFields });
    const first = store.findCached("posts")!;
    expect(store.findCached("posts")).toBe(first);
    expect(store.findCached(first.id)).toBe(first);
    await store.save({ name: "tags", fields: postFields });
    expect(store.findCached("posts")).not.toBe(first);
    expect(store.findCached("posts")).toEqual(first);
  });

  test("sees a create, update, delete and import at once", async () => {
    expect(store.findCached("posts")).toBeNull();
    const c = await store.save({ name: "posts", fields: postFields });
    expect(store.findCached("posts")!.id).toBe(c.id);
    await store.save({ ...store.find("posts")!, listRule: "id != ''" });
    expect(store.findCached("posts")!.listRule).toBe("id != ''");
    await store.delete("posts");
    expect(store.findCached("posts")).toBeNull();
    await store.import(
      [{ name: "tags", type: "base", fields: postFields }],
      false,
    );
    expect(store.findCached("tags")!.name).toBe("tags");
  });

  test("sees a raw SQL update to _collections", async () => {
    const c = await store.save({ name: "posts", fields: postFields });
    expect(store.findCached("posts")).not.toBeNull();
    await db.write(() =>
      db.run("UPDATE _collections SET name = 'renamed' WHERE id = ?", [c.id]),
    );
    expect(store.findCached("posts")).toBeNull();
    expect(store.findCached("renamed")!.id).toBe(c.id);
  });

  test("never sees a change that was rolled back", async () => {
    expect(store.findCached("posts")).toBeNull();
    await expect(
      db.write(async () => {
        await store.save({ name: "posts", fields: postFields });
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");
    expect(store.findCached("posts")).toBeNull();
  });

  test("inside db.write sees the uncommitted collection", async () => {
    store.findCached("posts");
    await db.write(async () => {
      await store.save({ name: "posts", fields: postFields });
      expect(store.findCached("posts")!.name).toBe("posts");
    });
  });

  test("matches names case-insensitively", async () => {
    const c = await store.save({ name: "posts", fields: postFields });
    expect(store.findCached("POSTS")!.id).toBe(c.id);
  });
});
