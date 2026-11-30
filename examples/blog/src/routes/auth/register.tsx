import { Button, TextField } from "@heybejs/ui";
import { useForm } from "@tanstack/react-form";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AuthCard, FormError } from "../../components/auth/AuthCard";
import { errorText } from "../../lib/errors";
import { heybe } from "../../lib/heybe";

export const Route = createFileRoute("/auth/register")({ component: Register });

function Register() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const form = useForm({
    defaultValues: { name: "", email: "", password: "" },
    onSubmit: async ({ value }) => {
      setError("");
      try {
        await heybe.records("users").create({
          ...value,
          passwordConfirm: value.password,
        });
        await heybe.auth("users").withPassword(value.email, value.password);
        // Needs SMTP; signing up works without it
        await heybe
          .auth("users")
          .requestVerification(value.email)
          .catch(() => {});
        await navigate({ to: "/dashboard" });
      } catch (err) {
        setError(errorText(err));
      }
    },
  });

  return (
    <AuthCard title="Create an account">
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          form.handleSubmit();
        }}
      >
        <form.Field name="name">
          {(field) => (
            <TextField
              label="Name"
              autoComplete="name"
              required
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          )}
        </form.Field>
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
              autoComplete="new-password"
              hint="At least 8 characters."
              minLength={8}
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
              Create account
            </Button>
          )}
        </form.Subscribe>
      </form>
      <p className="text-xs">
        Already have an account?{" "}
        <Link to="/auth/login" className="text-accent-text underline">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}
