import { migrate } from "@heybejs/core";

export default migrate(async (app) => {
  const demo = await app.records("users").create({
    email: "demo@example.com",
    password: "demo-password-123",
    passwordConfirm: "demo-password-123",
    verified: true,
    name: "Demo Author",
  });
  const reader = await app.records("users").create({
    email: "reader@example.com",
    password: "reader-password-123",
    passwordConfirm: "reader-password-123",
    verified: true,
    name: "Sam Reader",
  });

  const categories = app.records("categories");
  const news = await categories.create({ name: "News", slug: "news" });
  const guides = await categories.create({ name: "Guides", slug: "guides" });

  const posts = app.records("posts");
  const base = { author: demo.id };
  const hello = await posts.create({
    ...base,
    title: "Hello, Heybe",
    slug: "hello-heybe",
    excerpt: "Why this blog runs on a single binary.",
    body: "This blog is a small example app. Posts, comments and sign-in all come from one Heybe server.",
    status: "published",
    publishedAt: "2026-01-10 09:00:00.000Z",
    category: news.id,
  });
  await posts.create({
    ...base,
    title: "Writing rules instead of endpoints",
    slug: "writing-rules-instead-of-endpoints",
    excerpt: "API rules decide who can read and change each record.",
    body: "Guests see published posts. Only the author can edit or delete them. No custom endpoints needed.",
    status: "published",
    publishedAt: "2026-01-12 09:00:00.000Z",
    category: guides.id,
  });
  await posts.create({
    ...base,
    title: "Live comments",
    slug: "live-comments",
    excerpt: "Comments arrive in every open tab through realtime.",
    body: "Open this post in two tabs and add a comment in one of them.",
    status: "published",
    publishedAt: "2026-01-15 09:00:00.000Z",
    category: guides.id,
  });
  await posts.create({
    ...base,
    title: "Draft: what comes next",
    slug: "draft-what-comes-next",
    excerpt: "Only the author sees this one.",
    body: "Work in progress.",
    status: "draft",
    category: news.id,
  });

  const comments = app.records("comments");
  await comments.create({
    post: hello.id,
    author: reader.id,
    body: "Nice to see a full example.",
    status: "visible",
  });
  await comments.create({
    post: hello.id,
    author: demo.id,
    body: "Thanks for reading!",
    status: "visible",
  });
  await comments.create({
    post: hello.id,
    author: reader.id,
    body: "This one is hidden by the author.",
    status: "hidden",
  });
});
