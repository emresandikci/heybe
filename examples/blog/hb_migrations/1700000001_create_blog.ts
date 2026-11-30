import { migrate, newCollection } from "@heybejs/core";

export default migrate(
  async (app) => {
    // users ships with name and avatar; viewing is public so guests can see author names
    const users = app.collections.require("users");
    users.viewRule = "";
    await app.collections.save(users);

    await app.collections.save(
      newCollection({
        name: "categories",
        type: "base",
        listRule: "",
        viewRule: "",
        createRule: '@request.auth.id != ""',
        updateRule: '@request.auth.id != ""',
        deleteRule: '@request.auth.id != ""',
        fields: [
          { type: "text", name: "name", required: true },
          { type: "text", name: "slug" },
        ],
        indexes: [
          "CREATE UNIQUE INDEX idx_categories_slug ON categories (slug)",
        ],
      }),
      true,
    );

    await app.collections.save(
      newCollection({
        name: "posts",
        type: "base",
        listRule: 'status = "published" || author = @request.auth.id',
        viewRule: 'status = "published" || author = @request.auth.id',
        createRule: '@request.auth.id != "" && author = @request.auth.id',
        updateRule:
          "author = @request.auth.id && (@request.body.author:isset = false || @request.body.author = @request.auth.id)",
        deleteRule: "author = @request.auth.id",
        fields: [
          { type: "text", name: "title", required: true },
          { type: "text", name: "slug" },
          { type: "text", name: "excerpt" },
          { type: "editor", name: "body" },
          {
            type: "file",
            name: "cover",
            maxSelect: 1,
            mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/gif"],
            thumbs: ["600x400"],
          },
          {
            type: "select",
            name: "status",
            maxSelect: 1,
            values: ["draft", "published"],
          },
          { type: "date", name: "publishedAt" },
          {
            type: "relation",
            name: "category",
            maxSelect: 1,
            collectionId: app.collections.require("categories").id,
          },
          {
            type: "relation",
            name: "author",
            required: true,
            maxSelect: 1,
            collectionId: users.id,
          },
          { type: "autodate", name: "created", onCreate: true },
          { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
        ],
        indexes: ["CREATE UNIQUE INDEX idx_posts_slug ON posts (slug)"],
      }),
      true,
    );

    await app.collections.save(
      newCollection({
        name: "comments",
        type: "base",
        // Comments of a draft post stay hidden, except from the post author.
        listRule:
          '(status = "visible" && post.status = "published") || post.author = @request.auth.id',
        viewRule:
          '(status = "visible" && post.status = "published") || post.author = @request.auth.id',
        createRule:
          '@request.auth.id != "" && author = @request.auth.id && post.status = "published" && (@request.body.status:isset = false || @request.body.status = "visible")',
        // Moderation only: the post author may change status, nothing else.
        updateRule:
          "post.author = @request.auth.id && @request.body.body:isset = false && @request.body.author:isset = false && @request.body.post:isset = false",
        deleteRule:
          "author = @request.auth.id || post.author = @request.auth.id",
        fields: [
          {
            type: "relation",
            name: "post",
            required: true,
            maxSelect: 1,
            cascadeDelete: true,
            collectionId: app.collections.require("posts").id,
          },
          {
            type: "relation",
            name: "author",
            required: true,
            maxSelect: 1,
            collectionId: users.id,
          },
          { type: "text", name: "body", required: true },
          {
            type: "select",
            name: "status",
            maxSelect: 1,
            values: ["visible", "hidden"],
          },
          { type: "autodate", name: "created", onCreate: true },
          { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
        ],
      }),
      true,
    );
  },
  async (app) => {
    for (const name of ["comments", "posts", "categories"])
      await app.collections.delete(name);
  },
);
