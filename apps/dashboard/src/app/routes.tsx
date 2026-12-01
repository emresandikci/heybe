import {
  Outlet,
  createRootRouteWithContext,
  createRoute,
  lazyRouteComponent,
  redirect,
} from "@tanstack/react-router";
import {
  guestOnly,
  installerGuard,
  loginGuard,
  requireSuperuser,
} from "../auth/session";
import { NotFound } from "../layout/NotFound";
import { Shell } from "../layout/Shell";
import { validateLogsSearch, validateRecordsSearch } from "./search";
import type { AppContext } from "./context";

const page = (load: () => Promise<Record<string, unknown>>, name: string) =>
  lazyRouteComponent(load as never, name);

export const rootRoute = createRootRouteWithContext<AppContext>()({
  component: Outlet,
});

const shellRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "shell",
  beforeLoad: requireSuperuser,
  component: Shell,
});

export const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  validateSearch: (search: Record<string, unknown>): { redirect?: string } =>
    typeof search.redirect === "string" ? { redirect: search.redirect } : {},
  beforeLoad: loginGuard,
  component: page(() => import("../auth/LoginPage"), "LoginPage"),
});

const requestResetRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/request-password-reset",
  beforeLoad: guestOnly,
  component: page(() => import("../auth/RequestResetPage"), "RequestResetPage"),
});

export const installerStartRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/hbinstall",
  beforeLoad: installerGuard,
  component: page(() => import("../auth/InstallerPage"), "InstallerStartPage"),
});

export const installerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/hbinstall/$token",
  beforeLoad: installerGuard,
  component: page(() => import("../auth/InstallerPage"), "InstallerPage"),
});

const publicRoutes = [
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/auth/confirm-verification/$token",
    component: page(
      () => import("../auth/public/ConfirmVerificationPage"),
      "ConfirmVerificationPage",
    ),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/auth/confirm-password-reset/$token",
    component: page(
      () => import("../auth/public/ConfirmPasswordResetPage"),
      "ConfirmPasswordResetPage",
    ),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/auth/confirm-email-change/$token",
    component: page(
      () => import("../auth/public/ConfirmEmailChangePage"),
      "ConfirmEmailChangePage",
    ),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/auth/oauth2-redirect-success",
    component: lazyRouteComponent(() =>
      import("../auth/public/OAuth2RedirectPage").then((m) => ({
        default: () => <m.OAuth2RedirectPage success />,
      })),
    ),
  }),
  createRoute({
    getParentRoute: () => rootRoute,
    path: "/auth/oauth2-redirect-failure",
    component: lazyRouteComponent(() =>
      import("../auth/public/OAuth2RedirectPage").then((m) => ({
        default: () => <m.OAuth2RedirectPage success={false} />,
      })),
    ),
  }),
];

const indexRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/collections" });
  },
});

const collectionsRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: "/collections",
  component: page(
    () => import("../collections/CollectionsLayout"),
    "CollectionsLayout",
  ),
});

const collectionsIndexRoute = createRoute({
  getParentRoute: () => collectionsRoute,
  path: "/",
  component: page(
    () => import("../collections/CollectionsLayout"),
    "CollectionsIndex",
  ),
});

const collectionRoute = createRoute({
  getParentRoute: () => collectionsRoute,
  path: "$collectionId",
  validateSearch: validateRecordsSearch,
  component: page(
    () => import("../collections/CollectionsLayout"),
    "CollectionPage",
  ),
});

const logsRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: "/logs",
  validateSearch: validateLogsSearch,
  component: page(() => import("../logs/LogsPage"), "LogsPage"),
});

const extensionRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: "/ext/$",
  component: page(() => import("../extensions/ExtensionPage"), "ExtensionPage"),
});

const notFoundRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: "$",
  component: NotFound,
});

const settingsRoute = createRoute({
  getParentRoute: () => shellRoute,
  path: "/settings",
  component: page(() => import("../settings/SettingsLayout"), "SettingsLayout"),
});

const settingsIndexRoute = createRoute({
  getParentRoute: () => settingsRoute,
  path: "/",
  component: page(
    () => import("../settings/ApplicationPage"),
    "ApplicationPage",
  ),
});

const settingsPage = <P extends string>(
  path: P,
  component: ReturnType<typeof page>,
) => createRoute({ getParentRoute: () => settingsRoute, path, component });

const settingsPages = [
  settingsPage(
    "mail",
    page(() => import("../settings/MailPage"), "MailPage"),
  ),
  settingsPage(
    "storage",
    page(() => import("../settings/StoragePage"), "StoragePage"),
  ),
  settingsPage(
    "backups",
    page(() => import("../settings/BackupsPage"), "BackupsPage"),
  ),
  settingsPage(
    "crons",
    page(() => import("../settings/CronsPage"), "CronsPage"),
  ),
  settingsPage(
    "export-collections",
    page(() => import("../settings/ExportPage"), "ExportPage"),
  ),
  settingsPage(
    "import-collections",
    page(() => import("../settings/ImportPage"), "ImportPage"),
  ),
  settingsPage(
    "sql",
    page(() => import("../settings/SqlPage"), "SqlPage"),
  ),
  settingsPage(
    "auth-providers",
    page(() => import("../settings/AuthProvidersPage"), "AuthProvidersPage"),
  ),
];

export const routeTree = rootRoute.addChildren([
  loginRoute,
  requestResetRoute,
  installerStartRoute,
  installerRoute,
  ...publicRoutes,
  shellRoute.addChildren([
    indexRoute,
    collectionsRoute.addChildren([collectionsIndexRoute, collectionRoute]),
    logsRoute,
    extensionRoute,
    notFoundRoute,
    settingsRoute.addChildren([settingsIndexRoute, ...settingsPages]),
  ]),
]);
