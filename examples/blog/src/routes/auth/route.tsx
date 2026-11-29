import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { heybe } from "../../lib/heybe";

export const Route = createFileRoute("/auth")({
  beforeLoad: () => {
    if (heybe.authStore.isValid) throw redirect({ to: "/dashboard" });
  },
  component: () => (
    <main className="flex min-h-dvh items-center justify-center bg-bg p-4">
      <Outlet />
    </main>
  ),
});
