import { useCurrentFrame } from "remotion";
import { typed } from "../mockup/motion.ts";
import { Scene } from "../mockup/Scene.tsx";

const output = [
  "",
  "Server started at http://127.0.0.1:8090",
  "> Dashboard: http://127.0.0.1:8090/_/",
  "> REST API:  http://127.0.0.1:8090/api/",
  "",
  "(!) Launch the URL below in the browser if it hasn't been open already to create your first superuser account:",
  "http://127.0.0.1:8090/_/#/hbinstall/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "(you can also create your first superuser by running: heybe superuser upsert EMAIL PASS)",
];

export function Terminal() {
  const frame = useCurrentFrame();
  const command = typed("./heybe serve", frame, 14, 0.5);
  const lines = Math.max(0, Math.floor((frame - 42) / 4));
  return (
    <Scene caption="Download one binary and run it.">
      <div
        style={{
          width: 1700,
          height: 820,
          boxSizing: "border-box",
          padding: 48,
          borderRadius: 12,
          background: "#15151a",
          color: "#ececf1",
          boxShadow: "var(--hb-shadow-overlay)",
          fontFamily: "var(--hb-font-mono)",
          fontSize: 34,
          lineHeight: 1.5,
          whiteSpace: "pre-wrap",
        }}
      >
        <div>
          <span style={{ color: "#3aa6c9" }}>$ </span>
          {command}
        </div>
        {output.slice(0, lines).map((line, i) => (
          <div
            key={i}
            style={{
              color: i === 5 || i === 7 ? "#9a9aa6" : undefined,
              minHeight: "1.5em",
            }}
          >
            {line}
          </div>
        ))}
      </div>
    </Scene>
  );
}
