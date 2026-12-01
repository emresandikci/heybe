import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { afterEach, expect } from "bun:test";

(globalThis as { __HB_VERSION__?: string }).__HB_VERSION__ = "1.2.3";

GlobalRegistrator.register({ url: "http://localhost/_/" });

const { cleanup } = await import("@testing-library/react");
const { createdServers } = await import("./fake-server");

// Route pages load lazily; transpile them once here so the first test to open
// a page does not spend its 1s findBy budget on loading the module.
const pages = new Bun.Glob("**/*{Page,Layout}.tsx");
await Promise.all(
  [...pages.scanSync({ cwd: new URL("..", import.meta.url).pathname })].map(
    (file) => import(`../${file}`),
  ),
);

(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  const unmatched = createdServers
    .splice(0)
    .flatMap((s) => s.unmatched.map((r) => `${r.method} ${r.path}`));
  expect(unmatched).toEqual([]);
});
