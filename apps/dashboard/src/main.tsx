import { RouterProvider } from "@tanstack/react-router";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createDashboardClient } from "./app/client";
import { Providers, createQueryClient } from "./app/context";
import { createExtensionRegistry, loadExtensions } from "./app/extensions";
import { createAppRouter } from "./app/router";
import { isSuperuserSession, refreshSession } from "./auth/session";
import { initTheme } from "./app/theme";
import "@fontsource-variable/inter";
import "./styles.css";

initTheme();

const root = createRoot(document.getElementById("root")!);
root.render(
  <p role="status" className="p-6 text-sm text-muted">
    Loading...
  </p>,
);

const client = createDashboardClient();
const extensions = createExtensionRegistry();
try {
  if (isSuperuserSession(client)) await refreshSession(client);
} catch {
  // keep the stored session: the route guards decide what to show
}
await loadExtensions(extensions, client).catch(() => undefined);
const queryClient = createQueryClient();
const router = createAppRouter({ client, queryClient, extensions });

root.render(
  <StrictMode>
    <Providers
      client={client}
      queryClient={queryClient}
      extensions={extensions}
    >
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
);
