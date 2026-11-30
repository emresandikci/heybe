import { createFileRoute, redirect } from "@tanstack/react-router";
import { DashboardLayout } from "../../components/dashboard/DashboardLayout";
import { heybe } from "../../lib/heybe";

export const Route = createFileRoute("/dashboard")({
  beforeLoad: () => {
    if (!heybe.authStore.isValid) throw redirect({ to: "/auth/login" });
  },
  component: DashboardLayout,
});
