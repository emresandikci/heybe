import { Button, FileField, TextField, useToast } from "@heybejs/ui";
import { useForm } from "@tanstack/react-form";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { FormError } from "../../components/auth/AuthCard";
import { useAuthRecord } from "../../lib/auth";
import { errorText } from "../../lib/errors";
import { heybe } from "../../lib/heybe";

export const Route = createFileRoute("/dashboard/profile")({
  component: Profile,
});

function Profile() {
  const me = useAuthRecord()!;
  const toast = useToast();
  const [error, setError] = useState("");
  const [avatar, setAvatar] = useState<File>();
  const form = useForm({
    defaultValues: { name: String(me.name ?? "") },
    onSubmit: async ({ value }) => {
      setError("");
      try {
        // The client keeps the signed-in record in sync with this update
        await heybe
          .records("users")
          .update(me.id, { name: value.name, ...(avatar && { avatar }) });
        setAvatar(undefined);
        toast.success("Profile saved.");
      } catch (err) {
        setError(errorText(err));
      }
    },
  });
  const avatarUrl = heybe.files.url(me, String(me.avatar ?? ""), {
    thumb: "100x100",
  });

  return (
    <div className="flex max-w-md flex-col gap-4">
      <h1 className="text-xl font-semibold">Profile</h1>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit();
        }}
      >
        {avatarUrl && (
          <img
            src={avatarUrl}
            alt="Your avatar"
            className="size-20 rounded-full object-cover"
          />
        )}
        <form.Field name="name">
          {(field) => (
            <TextField
              label="Name"
              required
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          )}
        </form.Field>
        <FileField
          label="Avatar"
          accept="image/*"
          onChange={(files) => setAvatar(files[0])}
        />
        <FormError message={error} />
        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(submitting) => (
            <div>
              <Button type="submit" variant="primary" loading={submitting}>
                Save profile
              </Button>
            </div>
          )}
        </form.Subscribe>
      </form>
    </div>
  );
}
