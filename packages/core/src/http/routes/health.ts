import type { Router } from "../router";
import { needsInstaller } from "./installer";

const PROXY_HEADERS = ["CF-Connecting-IP", "Fly-Client-IP", "X-Forwarded-For"];

// PB apis/health.go
export function registerHealthRoutes(router: Router): void {
  router.route("GET", "/api/health", (e) => {
    try {
      e.app.db.get("SELECT 1");
    } catch {
      return e.json(503, {
        message: "Database is not available.",
        code: 503,
        data: {},
      });
    }
    let data: Record<string, unknown> = {};
    if (e.hasSuperuserAuth()) {
      const headers = [
        ...e.app.settings.current().trustedProxy.headers,
        ...PROXY_HEADERS,
      ];
      data = {
        canBackup: e.app.activeBackup === null,
        realIP: e.realIp(),
        possibleProxyHeader:
          headers.find((h) => (e.req.headers.get(h) ?? "") !== "") ?? "",
      };
    }
    if (needsInstaller(e.app)) data.needsSetup = true;
    return e.json(200, { message: "API is healthy.", code: 200, data });
  });
}
