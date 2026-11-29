import type { ReactNode } from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";

const FADE = 10;

export function Scene({
  caption,
  children,
}: {
  caption: string;
  children: ReactNode;
}) {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const opacity = interpolate(
    frame,
    [0, FADE, durationInFrames - FADE, durationInFrames],
    [0, 1, 1, 0],
  );
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity,
        background: "var(--hb-bg)",
        fontFamily: "var(--hb-font)",
        color: "var(--hb-text)",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 130,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {children}
      </div>
      <p
        style={{
          position: "absolute",
          bottom: 56,
          left: 0,
          right: 0,
          margin: 0,
          textAlign: "center",
          fontSize: 34,
          fontWeight: 500,
          letterSpacing: "-0.01em",
        }}
      >
        {caption}
      </p>
    </div>
  );
}
