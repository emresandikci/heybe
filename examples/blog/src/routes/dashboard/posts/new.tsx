import { useToast } from "@heybejs/ui";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PostForm } from "../../../components/dashboard/PostForm";
import { heybe } from "../../../lib/heybe";

export const Route = createFileRoute("/dashboard/posts/new")({
  component: NewPost,
});

function NewPost() {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold">New post</h1>
      <PostForm
        initial={{
          title: "",
          slug: "",
          excerpt: "",
          body: "",
          category: "",
          status: "draft",
        }}
        submitLabel="Create post"
        onSubmit={async (values, cover) => {
          const post = await heybe.records("posts").create({
            ...values,
            author: heybe.authStore.record!.id,
            cover: cover.file,
          });
          await queryClient.invalidateQueries({ queryKey: ["posts"] });
          toast.success("Post created.");
          await navigate({
            to: "/dashboard/posts/$id",
            params: { id: post.id },
          });
        }}
      />
    </div>
  );
}
