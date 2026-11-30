import { Button, TextField } from "@heybejs/ui";
import { useForm } from "@tanstack/react-form";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AuthCard, FormError } from "../../components/auth/AuthCard";
import { errorText } from "../../lib/errors";
import { heybe } from "../../lib/heybe";

export const Route = createFileRoute("/auth/login")({ component: Login });

function Login() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const form = useForm({
    defaultValues: { email: "", password: "" },
    onSubmit: async ({ value }) => {
      setError("");
      try {
        await heybe.auth("users").withPassword(value.email, value.password);
        await navigate({ to: "/dashboard" });
      } catch (err) {
        setError(errorText(err));
      }
    },
  });

  return (
    <AuthCard title="Sign in">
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
        <form.Field name="password">
          {(field) => (
            <TextField
              label="Password"
              type="password"
              autoComplete="current-password"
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
              Sign in
            </Button>
          )}
        </form.Subscribe>
      </form>
      <div className="flex justify-between text-xs">
        <Link to="/auth/forgot-password" className="text-accent-text underline">
          Forgot password?
        </Link>
        <Link to="/auth/register" className="text-accent-text underline">
          Create an account
        </Link>
      </div>
    </AuthCard>
  );
}
