import { Button, FileField, Select, TextField } from "@heybejs/ui";
import { useForm } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { errorText } from "../../lib/errors";
import { heybe } from "../../lib/heybe";
import { FormError } from "../auth/AuthCard";

export interface PostValues {
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  category: string;
  status: "draft" | "published";
}

export interface PostFormProps {
  initial: PostValues;
  // The stored cover file name, when the post already has one
  cover?: { url: string; name: string };
  submitLabel: string;
  onSubmit: (
    values: PostValues,
    cover: { file?: File; remove: boolean },
  ) => Promise<void>;
}

export function PostForm({
  initial,
  cover,
  submitLabel,
  onSubmit,
}: PostFormProps) {
  const [error, setError] = useState("");
  const [file, setFile] = useState<File>();
  const [removeCover, setRemoveCover] = useState(false);
  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      heybe.records("categories").findMany({ orderBy: { name: "asc" } }),
  });
  const form = useForm({
    defaultValues: initial,
    onSubmit: async ({ value }) => {
      setError("");
      try {
        await onSubmit(value, { file, remove: removeCover });
        setFile(undefined);
        setRemoveCover(false);
      } catch (err) {
        setError(errorText(err));
      }
    },
  });

  return (
    <form
      className="flex max-w-2xl flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        form.handleSubmit();
      }}
    >
      <form.Field name="title">
        {(field) => (
          <TextField
            label="Title"
            required
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
          />
        )}
      </form.Field>
      <form.Field name="slug">
        {(field) => (
          <TextField
            label="Slug"
            hint="Leave empty to generate it from the title."
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
          />
        )}
      </form.Field>
      <form.Field name="excerpt">
        {(field) => (
          <TextField
            label="Excerpt"
            value={field.state.value}
            onChange={(e) => field.handleChange(e.target.value)}
          />
        )}
      </form.Field>
      <form.Field name="body">
        {(field) => (
          <div className="flex flex-col gap-1">
            <label htmlFor="post-body" className="text-xs font-medium">
              Body
            </label>
            <textarea
              id="post-body"
              rows={10}
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              className="w-full rounded-control border border-field-line bg-field p-2.5 text-sm text-text focus-visible:outline-2 focus-visible:outline-focus"
            />
          </div>
        )}
      </form.Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <form.Field name="category">
          {(field) => (
            <Select
              label="Category"
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
            >
              <option value="">No category</option>
              {categories.data?.items.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          )}
        </form.Field>
        <form.Field name="status">
          {(field) => (
            <Select
              label="Status"
              value={field.state.value}
              onChange={(e) =>
                field.handleChange(e.target.value as PostValues["status"])
              }
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </Select>
          )}
        </form.Field>
      </div>
      <div className="flex flex-col gap-2">
        {cover && !removeCover && !file && (
          <div className="flex items-center gap-3">
            <img
              src={cover.url}
              alt="Current cover"
              className="h-20 w-30 rounded-base object-cover"
            />
            <Button size="sm" onClick={() => setRemoveCover(true)}>
              Remove cover
            </Button>
          </div>
        )}
        <FileField
          label={cover ? "Replace cover" : "Cover image"}
          accept="image/*"
          onChange={(files) => {
            setFile(files[0]);
            setRemoveCover(false);
          }}
        />
      </div>
      <FormError message={error} />
      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(submitting) => (
          <div>
            <Button type="submit" variant="primary" loading={submitting}>
              {submitLabel}
            </Button>
          </div>
        )}
      </form.Subscribe>
    </form>
  );
}
