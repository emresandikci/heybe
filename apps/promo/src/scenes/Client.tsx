import { useCurrentFrame } from "remotion";
import { Button } from "@heybejs/ui";
import { Code } from "../mockup/Code.tsx";
import {
  BrowserFrame,
  PageHeader,
  PostsTable,
  posts,
  Shell,
} from "../mockup/Dashboard.tsx";
import { progress } from "../mockup/motion.ts";
import { Scene } from "../mockup/Scene.tsx";

const query = `const posts = await heybe
  .records("posts")
  .findMany({
    where: {
      status: "published",
      views: { gt: 50 },
    },
    orderBy: { created: "desc" },
    page: 1,
    perPage: 30,
  });`;

const fresh = {
  id: "w2q6b9z4m1x8c3d",
  title: "Heybe is open source",
  status: "published" as const,
  views: 3,
};
const ARRIVES = 45;

export function Client() {
  const frame = useCurrentFrame();
  const rows =
    frame >= ARRIVES ? [fresh, ...posts.slice(0, 2)] : posts.slice(0, 2);
  const glow = 1 - progress(frame, ARRIVES + 4, 40);
  return (
    <Scene caption="Query from the browser. New records arrive in realtime.">
      <div style={{ display: "flex", gap: 40, alignItems: "center" }}>
        <div
          style={{
            width: 840,
            height: 800,
            boxSizing: "border-box",
            padding: "24px 28px",
            display: "flex",
            alignItems: "center",
            border: "1px solid var(--hb-line-strong)",
            borderRadius: 12,
            background: "var(--hb-surface)",
            boxShadow: "var(--hb-shadow-overlay)",
          }}
        >
          <Code text={query} fontSize={32} />
        </div>
        <BrowserFrame width={640} height={575} scale={1.3}>
          <Shell width={640} height={575} sidebar={false}>
            <PageHeader
              collection="posts"
              actions={<Button variant="primary">New record</Button>}
            />
            <PostsTable rows={rows} highlightId={fresh.id} highlight={glow} />
          </Shell>
        </BrowserFrame>
      </div>
    </Scene>
  );
}
