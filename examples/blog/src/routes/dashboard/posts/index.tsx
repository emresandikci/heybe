import {
  Badge,
  Button,
  EmptyState,
  Select,
  Table,
  Td,
  TextField,
  Th,
} from "@heybejs/ui";
import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { FileText, Plus } from "lucide-react";
import { useState } from "react";
import { Pager } from "../../../components/dashboard/Pager";
import { useAuthRecord } from "../../../lib/auth";
import { errorText } from "../../../lib/errors";
import { heybe } from "../../../lib/heybe";

export const Route = createFileRoute("/dashboard/posts/")({
  component: Posts,
});

function Posts() {
  const me = useAuthRecord()!;
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | "draft" | "published">("");
  const [category, setCategory] = useState("");

  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      heybe.records("categories").findMany({ orderBy: { name: "asc" } }),
  });
  const posts = useQuery({
    queryKey: ["posts", { page, search, status, category }],
    queryFn: () =>
      heybe.records("posts").findMany({
        where: {
          author: me.id,
          title: { like: search || undefined },
          status: status || undefined,
          category: category || undefined,
        },
        orderBy: { created: "desc" },
        expand: { category: true },
        page,
        perPage: 10,
      }),
  });

  const filter =
    (set: (v: string) => void) => (e: { target: { value: string } }) => {
      set(e.target.value);
      setPage(1);
    };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Posts</h1>
        <Link to="/dashboard/posts/new">
          <Button
            variant="primary"
            icon={<Plus size={15} strokeWidth={1.75} />}
          >
            New post
          </Button>
        </Link>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField
          label="Search title"
          value={search}
          onChange={filter(setSearch)}
        />
        <Select
          label="Status"
          value={status}
          onChange={filter((v) => setStatus(v as typeof status))}
        >
          <option value="">All</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </Select>
        <Select
          label="Category"
          value={category}
          onChange={filter(setCategory)}
        >
          <option value="">All</option>
          {categories.data?.items.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </div>
      {posts.error ? (
        <p role="alert">{errorText(posts.error)}</p>
      ) : posts.data?.items.length === 0 ? (
        <EmptyState title="No posts found" icon={<FileText size={16} />}>
          <p>Create your first post, or clear the filters.</p>
        </EmptyState>
      ) : (
        <Table caption="Your posts">
          <thead>
            <tr>
              <Th>Title</Th>
              <Th>Status</Th>
              <Th>Category</Th>
              <Th>Created</Th>
            </tr>
          </thead>
          <tbody>
            {posts.data?.items.map((p) => (
              <tr key={p.id}>
                <Td>
                  <Link
                    to="/dashboard/posts/$id"
                    params={{ id: p.id }}
                    className="font-medium text-accent-text underline"
                  >
                    {p.title}
                  </Link>
                </Td>
                <Td>
                  <Badge
                    tone={p.status === "published" ? "success" : "neutral"}
                  >
                    {p.status}
                  </Badge>
                </Td>
                <Td>{p.expand?.category?.name ?? ""}</Td>
                <Td>{p.created.slice(0, 10)}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <Pager
        page={page}
        totalPages={posts.data?.totalPages ?? 1}
        onPage={setPage}
      />
    </div>
  );
}
