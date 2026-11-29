import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useSearch } from "@tanstack/react-router";
import { AuthCard } from "../../components/auth/AuthCard";
import { errorText } from "../../lib/errors";
import { heybe } from "../../lib/heybe";

export const Route = createFileRoute("/auth/verify")({
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === "string" ? search.token : "",
  }),
  component: Verify,
});

function Verify() {
  const { token } = useSearch({ from: "/auth/verify" });
  const { isPending, error } = useQuery({
    queryKey: ["verify", token],
    queryFn: () => heybe.auth("users").confirmVerification(token),
    enabled: token !== "",
    retry: false,
  });

  return (
    <AuthCard title="Verify your email">
      {!token ? (
        <p>This verification link is missing its token.</p>
      ) : isPending ? (
        <p>Verifying...</p>
      ) : error ? (
        <p role="alert">{errorText(error)}</p>
      ) : (
        <p>Your email is verified.</p>
      )}
      <Link to="/auth/login" className="text-xs text-accent-text underline">
        Back to sign in
      </Link>
    </AuthCard>
  );
}
