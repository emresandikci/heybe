import type { Relation } from "@heybejs/query";

declare module "@heybejs/query" {
  interface Collections {
    categories: {
      id: string;
      name: string;
      slug: string;
    };
    comments: {
      id: string;
      post: Relation<"posts">;
      author: Relation<"users">;
      body: string;
      status: "visible" | "hidden";
      created: string;
      updated: string;
    };
    posts: {
      id: string;
      title: string;
      slug: string;
      excerpt: string;
      body: string;
      cover: string;
      status: "draft" | "published";
      publishedAt: string;
      category: Relation<"categories">;
      author: Relation<"users">;
      created: string;
      updated: string;
    };
    users: {
      id: string;
      email: string;
      emailVisibility: boolean;
      verified: boolean;
      name: string;
      avatar: string;
      created: string;
      updated: string;
    };
  }
}
export {};
