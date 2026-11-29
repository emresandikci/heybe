import { HeybeError } from "@heybejs/client";

// The server message plus any per-field messages, e.g. "Failed to create record. password: Must be at least 8 characters."
export function errorText(err: unknown): string {
  if (!(err instanceof HeybeError)) return "Something went wrong.";
  const data = (err.response.data ?? {}) as Record<
    string,
    { message?: string }
  >;
  const fields = Object.entries(data)
    .map(([name, e]) => (e.message ? `${name}: ${e.message}` : ""))
    .filter(Boolean);
  return [err.response.message, ...fields].filter(Boolean).join(" ");
}
