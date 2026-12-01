import { resolve } from "node:path";

export default (app: any) => {
  // Trim every message before it is saved
  app.onRecordCreate("messages", (e) => {
    e.record.set("text", String(e.record.get("text")).trim());
    return e.next();
  });

  // Serve the page next to hb_hooks, so one command runs everything
  app.get("/", (e) => e.file(resolve(app.hooksDir, "..", "index.html")));
};
