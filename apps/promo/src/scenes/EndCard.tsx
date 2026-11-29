import { useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { Logo } from "../mockup/Logo.tsx";
import { progress } from "../mockup/motion.ts";

export function EndCard() {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const enter = progress(frame, 0, 20);
  const out = interpolate(
    frame,
    [durationInFrames - 10, durationInFrames],
    [1, 0],
    { extrapolateLeft: "clamp" },
  );
  const rise = (delay: number) => ({
    opacity: progress(frame, delay, 20),
    transform: `translateY(${(1 - progress(frame, delay, 20)) * 12}px)`,
  });
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 24,
        background: "var(--hb-bg)",
        fontFamily: "var(--hb-font)",
        color: "var(--hb-text)",
        opacity: enter * out,
      }}
    >
      <div style={rise(0)}>
        <Logo size={150} />
      </div>
      <div
        style={{
          ...rise(6),
          fontSize: 100,
          fontWeight: 600,
          letterSpacing: "-0.03em",
        }}
      >
        Heybe
      </div>
      <div style={{ ...rise(12), fontSize: 38, color: "var(--hb-text-muted)" }}>
        Open source backend in TypeScript. One binary.
      </div>
      <div
        style={{
          ...rise(18),
          fontSize: 30,
          fontFamily: "var(--hb-font-mono)",
          color: "var(--hb-accent-text)",
        }}
      >
        github.com/emresandikci/heybe
      </div>
    </div>
  );
}
