import { Button } from "@heybejs/ui";
import {
  BrowserFrame,
  PageHeader,
  PostsTable,
  posts,
  Shell,
} from "../mockup/Dashboard.tsx";
import { Logo } from "../mockup/Logo.tsx";

export function SocialPreview() {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        boxSizing: "border-box",
        padding: 40,
        display: "flex",
        alignItems: "center",
        gap: 40,
        background: "var(--hb-bg)",
        fontFamily: "var(--hb-font)",
        color: "var(--hb-text)",
      }}
    >
      <div
        style={{
          width: 480,
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        <Logo size={88} />
        <div
          style={{
            fontSize: 76,
            fontWeight: 600,
            letterSpacing: "-0.03em",
            lineHeight: 1,
          }}
        >
          Heybe
        </div>
        <div
          style={{
            fontSize: 28,
            lineHeight: 1.3,
            color: "var(--hb-text-muted)",
          }}
        >
          Open source backend in TypeScript. One binary.
        </div>
      </div>
      <BrowserFrame width={1200} height={560} scale={0.56}>
        <Shell height={560}>
          <PageHeader
            collection="posts"
            actions={<Button variant="primary">New record</Button>}
          />
          <PostsTable rows={posts} />
        </Shell>
      </BrowserFrame>
    </div>
  );
}
