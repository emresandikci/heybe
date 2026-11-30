import { Badge, Button, EmptyState, useConfirm, useToast } from "@heybejs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { MessageSquare } from "lucide-react";
import { useState } from "react";
import { Pager } from "../../components/dashboard/Pager";
import { useAuthRecord } from "../../lib/auth";
import { errorText } from "../../lib/errors";
import { heybe } from "../../lib/heybe";

export const Route = createFileRoute("/dashboard/comments")({
  component: Comments,
});

function Comments() {
  const me = useAuthRecord()!;
  const queryClient = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const [page, setPage] = useState(1);
  const comments = useQuery({
    queryKey: ["comments", "mine", page],
    queryFn: () =>
      heybe.records("comments").findMany({
        // The list rule also lets you see other people's visible comments
        filter: `post.author = "${me.id}"`,
        orderBy: { created: "desc" },
        expand: { post: true, author: true },
        page,
        perPage: 10,
      }),
  });

  const mutation = useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["comments"] }),
    onError: (err) => toast.error(errorText(err)),
  });

  const remove = async (id: string) => {
    const ok = await confirm({
      title: "Delete comment",
      message: "This comment will be deleted for good.",
      confirmLabel: "Delete comment",
      danger: true,
    });
    if (ok) mutation.mutate(() => heybe.records("comments").delete(id));
  };

  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <h1 className="text-xl font-semibold">Comments</h1>
      {comments.error ? (
        <p role="alert">{errorText(comments.error)}</p>
      ) : comments.data?.items.length === 0 ? (
        <EmptyState title="No comments yet" icon={<MessageSquare size={16} />}>
          <p>Comments on your posts show up here.</p>
        </EmptyState>
      ) : (
        <ul className="flex flex-col divide-y divide-line rounded-base border border-line bg-surface">
          {comments.data?.items.map((c) => (
            <li key={c.id} className="flex items-start gap-3 p-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted">
                  {c.expand?.author?.name} on {c.expand?.post?.title}
                </p>
                <p>{c.body}</p>
              </div>
              <Badge tone={c.status === "visible" ? "success" : "warning"}>
                {c.status}
              </Badge>
              <Button
                size="sm"
                onClick={() =>
                  mutation.mutate(() =>
                    heybe.records("comments").update(c.id, {
                      status: c.status === "visible" ? "hidden" : "visible",
                    }),
                  )
                }
              >
                {c.status === "visible" ? "Hide" : "Show"}
              </Button>
              <Button size="sm" variant="danger" onClick={() => remove(c.id)}>
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
      <Pager
        page={page}
        totalPages={comments.data?.totalPages ?? 1}
        onPage={setPage}
      />
    </div>
  );
}
