import type { ErrorComponentProps } from "@tanstack/react-router";
import { Button, EmptyState } from "@heybejs/ui";
import { errorMessage } from "../app/errors";

const STALE_CHUNK =
  /dynamically imported module|importing a module script|Loading chunk|Failed to fetch/i;

export function RouteError({ error, reset }: ErrorComponentProps) {
  const stale = error instanceof Error && STALE_CHUNK.test(error.message);
  return (
    <div role="alert" className="p-6">
      <EmptyState
        title={
          stale
            ? "A new version is available."
            : "Something went wrong on this page."
        }
      >
        {!stale && <p className="text-sm">{errorMessage(error)}</p>}
        <Button onClick={stale ? () => location.reload() : reset}>
          {stale ? "Reload" : "Retry"}
        </Button>
      </EmptyState>
    </div>
  );
}
