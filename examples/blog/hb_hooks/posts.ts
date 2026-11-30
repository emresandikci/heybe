import { RecordHooks } from "@heybejs/core";
import type { App, HookEvents } from "@heybejs/core";

const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

class PostHooks extends RecordHooks {
  collection = "posts";

  onCreate(e: HookEvents["onRecordCreate"]) {
    return this.prepare(e);
  }

  onUpdate(e: HookEvents["onRecordUpdate"]) {
    return this.prepare(e);
  }

  private async prepare(
    e: HookEvents["onRecordCreate"] | HookEvents["onRecordUpdate"],
  ) {
    const post = e.record;

    if (!post.get("slug")) {
      const base = slugify(String(post.get("title"))) || "post";
      let slug = base;
      for (let n = 2; ; n++) {
        const taken = await e.app
          .records("posts")
          .findMany({ where: { slug, id: { neq: post.id } }, perPage: 1 });
        if (taken.items.length === 0) break;
        slug = `${base}-${n}`;
      }
      post.set("slug", slug);
    }

    if (post.get("status") === "published" && !post.get("publishedAt"))
      post.set("publishedAt", new Date().toISOString());

    return e.next();
  }
}

export default (app: App) => app.register(PostHooks);
