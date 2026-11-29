import { Badge, EmptyState, Select } from "@heybejs/ui";
import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Newspaper } from "lucide-react";
import { useState } from "react";
import { Pager } from "../components/dashboard/Pager";
import { SiteLayout } from "../components/site/SiteLayout";
import { errorText } from "../lib/errors";
import { heybe } from "../lib/heybe";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      heybe.records("categories").findMany({ orderBy: { name: "asc" } }),
  });
  const posts = useQuery({
    queryKey: ["posts", "published", { category, page }],
    queryFn: () =>
      heybe.records("posts").findMany({
        where: { status: "published", category: category || undefined },
        orderBy: { publishedAt: "desc" },
        expand: { category: true, author: true },
        page,
        perPage: 6,
      }),
  });

  return (
    <SiteLayout>
      <div className="flex flex-col gap-6">
        <div className="flex items-end justify-between gap-4">
          <h1 className="text-2xl font-semibold">Latest posts</h1>
          <div className="w-48">
            <Select
              label="Category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All</option>
              {categories.data?.items.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
        {posts.error ? (
          <p role="alert">{errorText(posts.error)}</p>
        ) : posts.data?.items.length === 0 ? (
          <EmptyState title="No posts yet" icon={<Newspaper size={16} />}>
            <p>Try another category.</p>
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-4">
            {posts.data?.items.map((p) => (
              <li
                key={p.id}
                className="flex gap-4 rounded-base border border-line bg-surface p-4"
              >
                {p.cover && (
                  <img
                    src={heybe.files.url(p, p.cover, { thumb: "600x400" })}
                    alt=""
                    className="h-24 w-36 shrink-0 rounded-base object-cover"
                  />
                )}
                <div className="flex min-w-0 flex-col gap-1">
                  <Link
                    to="/posts/$slug"
                    params={{ slug: p.slug }}
                    className="text-lg font-semibold hover:underline"
                  >
                    {p.title}
                  </Link>
                  <p className="text-xs text-muted">
                    {p.expand?.author?.name} · {p.publishedAt.slice(0, 10)}
                  </p>
                  <p>{p.excerpt}</p>
                  {p.expand?.category && (
                    <div>
                      <Badge tone="neutral">{p.expand.category.name}</Badge>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pager
          page={page}
          totalPages={posts.data?.totalPages ?? 1}
          onPage={setPage}
        />
      </div>
    </SiteLayout>
  );
}
