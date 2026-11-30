import { Button, useConfirm, useToast } from "@heybejs/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { PostForm } from "../../../components/dashboard/PostForm";
import { errorText } from "../../../lib/errors";
import { heybe } from "../../../lib/heybe";

export const Route = createFileRoute("/dashboard/posts/$id")({
  component: EditPost,
});

function EditPost() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const post = useQuery({
    queryKey: ["posts", id],
    queryFn: () => heybe.records("posts").findOne(id),
  });

  if (post.isPending) return <p>Loading...</p>;
  if (post.error) return <p role="alert">{errorText(post.error)}</p>;
  const p = post.data;

  const remove = async () => {
    const ok = await confirm({
      title: "Delete post",
      message: `"${p.title}" and its comments will be deleted for good.`,
      confirmLabel: "Delete post",
      danger: true,
    });
    if (!ok) return;
    try {
      await heybe.records("posts").delete(id);
      // Otherwise the invalidation below refetches the deleted post and gets a 404
      queryClient.removeQueries({ queryKey: ["posts", id] });
      await queryClient.invalidateQueries({ queryKey: ["posts"] });
      toast.success("Post deleted.");
      await navigate({ to: "/dashboard/posts" });
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Edit post</h1>
        <Button
          variant="danger"
          icon={<Trash2 size={15} strokeWidth={1.75} />}
          onClick={remove}
        >
          Delete
        </Button>
      </div>
      <PostForm
        // Remount with the saved values after each save
        key={p.updated}
        initial={{
          title: p.title,
          slug: p.slug,
          excerpt: p.excerpt,
          body: p.body,
          category: p.category,
          status: p.status,
        }}
        cover={
          p.cover
            ? {
                name: p.cover,
                url: heybe.files.url(p, p.cover, { thumb: "600x400" }),
              }
            : undefined
        }
        submitLabel="Save changes"
        onSubmit={async (values, cover) => {
          const saved = await heybe.records("posts").update(id, {
            ...values,
            ...(cover.file && { cover: cover.file }),
            ...(cover.remove && { "cover-": [p.cover] }),
          });
          queryClient.setQueryData(["posts", id], saved);
          await queryClient.invalidateQueries({ queryKey: ["posts"] });
          toast.success("Post saved.");
        }}
      />
    </div>
  );
}
