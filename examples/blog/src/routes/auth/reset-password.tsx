import { Button, TextField } from "@heybejs/ui";
import { useForm } from "@tanstack/react-form";
import {
  Link,
  createFileRoute,
  useNavigate,
  useSearch,
} from "@tanstack/react-router";
import { useState } from "react";
import { AuthCard, FormError } from "../../components/auth/AuthCard";
import { errorText } from "../../lib/errors";
import { heybe } from "../../lib/heybe";

export const Route = createFileRoute("/auth/reset-password")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === "string" ? search.token : "",
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const { token } = useSearch({ from: "/auth/reset-password" });
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const form = useForm({
    defaultValues: { password: "", passwordConfirm: "" },
    onSubmit: async ({ value }) => {
      setError("");
      try {
        await heybe
          .auth("users")
          .confirmPasswordReset(token, value.password, value.passwordConfirm);
        await navigate({ to: "/auth/login" });
      } catch (err) {
        setError(errorText(err));
      }
    },
  });

  return (
    <AuthCard title="Choose a new password">
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit();
        }}
      >
        <form.Field name="password">
          {(field) => (
            <TextField
              label="New password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          )}
        </form.Field>
        <form.Field name="passwordConfirm">
          {(field) => (
            <TextField
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              required
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          )}
        </form.Field>
        <FormError
          message={token ? error : "This reset link is missing its token."}
        />
        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(submitting) => (
            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              disabled={!token}
            >
              Save password
            </Button>
          )}
        </form.Subscribe>
      </form>
      <Link to="/auth/login" className="text-xs text-accent-text underline">
        Back to sign in
      </Link>
    </AuthCard>
  );
}
