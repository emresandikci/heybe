import {
  Button,
  EmptyState,
  TextField,
  useConfirm,
  useToast,
} from "@heybejs/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Tags } from "lucide-react";
import { useState } from "react";
import { errorText } from "../../lib/errors";
import { heybe } from "../../lib/heybe";

export const Route = createFileRoute("/dashboard/categories")({
  component: Categories,
});

const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function Categories() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string }>();
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      heybe.records("categories").findMany({ orderBy: { name: "asc" } }),
  });

  const mutation = useMutation({
    mutationFn: (run: () => Promise<unknown>) => run(),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["categories"] }),
    onError: (err) => toast.error(errorText(err)),
  });

  const create = () =>
    mutation.mutate(async () => {
      await heybe.records("categories").create({ name, slug: slugify(name) });
      setName("");
    });

  const rename = () =>
    mutation.mutate(async () => {
      await heybe
        .records("categories")
        .update(editing!.id, { name: editing!.name });
      setEditing(undefined);
    });

  const remove = async (id: string, label: string) => {
    const ok = await confirm({
      title: "Delete category",
      message: `"${label}" will be deleted. Posts in it keep existing, without a category.`,
      confirmLabel: "Delete category",
      danger: true,
    });
    if (ok) mutation.mutate(() => heybe.records("categories").delete(id));
  };

  return (
    <div className="flex max-w-xl flex-col gap-4">
      <h1 className="text-xl font-semibold">Categories</h1>
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          create();
        }}
      >
        <div className="flex-1">
          <TextField
            label="New category"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <Button type="submit" variant="primary">
          Add category
        </Button>
      </form>
      {categories.data?.items.length === 0 && (
        <EmptyState title="No categories yet" icon={<Tags size={16} />}>
          <p>Add one above to group your posts.</p>
        </EmptyState>
      )}
      <ul className="flex flex-col divide-y divide-line rounded-base border border-line bg-surface">
        {categories.data?.items.map((c) => (
          <li key={c.id} className="flex items-center gap-2 p-2.5">
            {editing?.id === c.id ? (
              <>
                <div className="flex-1">
                  <TextField
                    label="Category name"
                    value={editing.name}
                    onChange={(e) =>
                      setEditing({ id: c.id, name: e.target.value })
                    }
                  />
                </div>
                <Button variant="primary" onClick={rename}>
                  Save
                </Button>
                <Button onClick={() => setEditing(undefined)}>Cancel</Button>
              </>
            ) : (
              <>
                <span className="flex-1">{c.name}</span>
                <Button
                  size="sm"
                  onClick={() => setEditing({ id: c.id, name: c.name })}
                >
                  Rename
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => remove(c.id, c.name)}
                >
                  Delete
                </Button>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
