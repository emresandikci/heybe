import "@heybejs/ui/style.css";
import { continueRender, delayRender } from "remotion";
import { loadFont } from "@remotion/fonts";
import inter from "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2";

document.documentElement.dataset.theme = "light";

const handle = delayRender("Inter");
void loadFont({ family: "Inter Variable", url: inter, weight: "100 900" }).then(
  () => continueRender(handle),
);

// the ui stylesheet ships no preflight, which the dashboard gets from its own build
const reset = document.createElement("style");
reset.textContent =
  "@layer base { button { border: 0 solid; background: none; font: inherit; color: inherit; } }";
document.head.append(reset);
