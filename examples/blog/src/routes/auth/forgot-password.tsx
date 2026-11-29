import { Button, TextField } from "@heybejs/ui";
import { useForm } from "@tanstack/react-form";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AuthCard, FormError } from "../../components/auth/AuthCard";
import { errorText } from "../../lib/errors";
import { heybe } from "../../lib/heybe";

export const Route = createFileRoute("/auth/forgot-password")({
  component: ForgotPassword,
});

function ForgotPassword() {
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const form = useForm({
    defaultValues: { email: "" },
    onSubmit: async ({ value }) => {
      setError("");
      try {
        await heybe.auth("users").requestPasswordReset(value.email);
        setSent(true);
      } catch (err) {
        setError(errorText(err));
      }
    },
  });

  return (
    <AuthCard title="Reset your password">
      {sent ? (
        <p>If that email has an account, a reset link is on its way.</p>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            form.handleSubmit();
          }}
        >
          <form.Field name="email">
            {(field) => (
              <TextField
                label="Email"
                type="email"
                autoComplete="email"
                required
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            )}
          </form.Field>
          <FormError message={error} />
          <form.Subscribe selector={(s) => s.isSubmitting}>
            {(submitting) => (
              <Button type="submit" variant="primary" loading={submitting}>
                Send reset link
              </Button>
            )}
          </form.Subscribe>
        </form>
      )}
      <Link to="/auth/login" className="text-xs text-accent-text underline">
        Back to sign in
      </Link>
    </AuthCard>
  );
}
