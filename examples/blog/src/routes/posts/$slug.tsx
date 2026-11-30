import { Button, EmptyState } from "@heybejs/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { HeybeError } from "@heybejs/client";
import { FileQuestion } from "lucide-react";
import { useEffect, useState } from "react";
import { FormError } from "../../components/auth/AuthCard";
import { SiteLayout } from "../../components/site/SiteLayout";
import { useAuthRecord } from "../../lib/auth";
import { errorText } from "../../lib/errors";
import { heybe } from "../../lib/heybe";

export const Route = createFileRoute("/posts/$slug")({ component: PostPage });

// Bodies are written by any signed-in user, so show them as text, never as HTML
const plainText = (html: string) =>
  new DOMParser().parseFromString(html, "text/html").body.textContent ?? "";

function PostPage() {
  const { slug } = Route.useParams();
  const post = useQuery({
    queryKey: ["posts", "slug", slug],
    queryFn: () =>
      heybe.records("posts").findFirst({
        where: { slug },
        expand: { author: true, category: true },
      }),
    retry: false,
  });
  const queryClient = useQueryClient();
  const postId = post.data?.id;
  const [unpublished, setUnpublished] = useState(false);

  // A reader who loses access (the post went back to draft or was deleted) gets a delete event.
  useEffect(() => {
    if (!postId) return;
    const unsubscribe = heybe.records("posts").subscribe(
      postId,
      ({ action, record }) => {
        setUnpublished(action === "delete");
        if (action !== "delete")
          queryClient.setQueryData(["posts", "slug", slug], record);
      },
      { expand: { author: true, category: true } },
    );
    return () => {
      unsubscribe.then((off) => off());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  if (post.isPending)
    return (
      <SiteLayout>
        <p>Loading...</p>
      </SiteLayout>
    );

  if (post.error) {
    const missing =
      post.error instanceof HeybeError && post.error.status === 404;
    return (
      <SiteLayout>
        {missing ? (
          <EmptyState title="Post not found" icon={<FileQuestion size={16} />}>
            <Link to="/" className="text-accent-text underline">
              Back to all posts
            </Link>
          </EmptyState>
        ) : (
          <p role="alert">{errorText(post.error)}</p>
        )}
      </SiteLayout>
    );
  }

  if (unpublished)
    return (
      <SiteLayout>
        <EmptyState
          title="This post is no longer published"
          icon={<FileQuestion size={16} />}
        >
          <Link to="/" className="text-accent-text underline">
            Back to all posts
          </Link>
        </EmptyState>
      </SiteLayout>
    );

  const p = post.data;
  return (
    <SiteLayout>
      <article className="flex flex-col gap-4">
        {p.cover && (
          <img
            src={heybe.files.url(p, p.cover)}
            alt=""
            className="max-h-96 w-full rounded-base object-cover"
          />
        )}
        <h1 className="text-3xl font-semibold">{p.title}</h1>
        <p className="text-xs text-muted">
          {p.expand?.author?.name}
          {p.publishedAt && ` · ${p.publishedAt.slice(0, 10)}`}
          {p.expand?.category && ` · ${p.expand.category.name}`}
        </p>
        <div className="whitespace-pre-line leading-relaxed">
          {plainText(p.body)}
        </div>
      </article>
      <Comments postId={p.id} />
    </SiteLayout>
  );
}

function Comments({ postId }: { postId: string }) {
  const me = useAuthRecord();
  const queryClient = useQueryClient();
  const key = ["comments", "post", postId];
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const comments = useQuery({
    queryKey: key,
    queryFn: () =>
      heybe.records("comments").findMany({
        where: { post: postId },
        orderBy: { created: "asc" },
        expand: { author: true },
        perPage: 100,
      }),
  });

  type Comment = NonNullable<typeof comments.data>["items"][number];
  const upsert = (c: Comment) =>
    queryClient.setQueryData(
      key,
      (old: typeof comments.data) =>
        old && {
          ...old,
          items: old.items.some((x) => x.id === c.id)
            ? old.items.map((x) => (x.id === c.id ? c : x))
            : [...old.items, c],
        },
    );

  useEffect(() => {
    const unsubscribe = heybe.records("comments").subscribe(
      "*",
      ({ action, record }) => {
        if (action === "delete")
          queryClient.setQueryData(
            key,
            (old: typeof comments.data) =>
              old && {
                ...old,
                items: old.items.filter((x) => x.id !== record.id),
              },
          );
        else upsert(record);
      },
      { where: { post: postId }, expand: { author: true } },
    );
    return () => {
      unsubscribe.then((off) => off());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  const send = async () => {
    setError("");
    setSending(true);
    try {
      const comment = await heybe
        .records("comments")
        .create(
          { post: postId, author: me!.id, body, status: "visible" },
          { expand: { author: true } },
        );
      upsert(comment);
      setBody("");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="mt-10 flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Comments</h2>
      <ul className="flex flex-col gap-3">
        {comments.data?.items.map((c) => (
          <li
            key={c.id}
            className="rounded-base border border-line bg-surface p-3"
          >
            <p className="text-xs text-muted">{c.expand?.author?.name}</p>
            <p className="whitespace-pre-line">{c.body}</p>
          </li>
        ))}
        {comments.data?.items.length === 0 && (
          <li className="text-muted">No comments yet.</li>
        )}
      </ul>
      {me ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <label htmlFor="comment-body" className="text-xs font-medium">
            Add a comment
          </label>
          <textarea
            id="comment-body"
            rows={3}
            required
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className="w-full rounded-control border border-field-line bg-field p-2.5 text-sm text-text focus-visible:outline-2 focus-visible:outline-focus"
          />
          <FormError message={error} />
          <div>
            <Button type="submit" variant="primary" loading={sending}>
              Post comment
            </Button>
          </div>
        </form>
      ) : (
        <p>
          <Link to="/auth/login" className="text-accent-text underline">
            Sign in
          </Link>{" "}
          to leave a comment.
        </p>
      )}
    </section>
  );
}
