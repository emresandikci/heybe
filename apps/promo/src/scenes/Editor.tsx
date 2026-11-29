import { useCurrentFrame } from "remotion";
import { Code } from "../mockup/Code.tsx";
import { typed } from "../mockup/motion.ts";
import { Scene } from "../mockup/Scene.tsx";

const hook = `import { RecordHooks } from "@heybejs/core";

class PostHooks extends RecordHooks {
  collection = "posts";

  async onCreate(e) {
    e.record.set("slug", slugify(e.record.get("title")));
    return e.next();
  }
}

export default (app) => app.register(PostHooks);`;

export function Editor() {
  const frame = useCurrentFrame();
  const text = typed(hook, frame, 14, 6);
  return (
    <Scene caption="Add behavior in TypeScript. No build step.">
      <div
        style={{
          width: 1700,
          height: 840,
          overflow: "hidden",
          border: "1px solid var(--hb-line-strong)",
          borderRadius: 12,
          background: "var(--hb-surface)",
          boxShadow: "var(--hb-shadow-overlay)",
        }}
      >
        <div
          style={{
            padding: "14px 28px",
            borderBottom: "1px solid var(--hb-line)",
            color: "var(--hb-text-muted)",
            fontFamily: "var(--hb-font-mono)",
            fontSize: 24,
          }}
        >
          hb_hooks/posts.ts
        </div>
        <div style={{ padding: "28px 32px" }}>
          <Code text={text} fontSize={38} caret />
        </div>
      </div>
    </Scene>
  );
}
