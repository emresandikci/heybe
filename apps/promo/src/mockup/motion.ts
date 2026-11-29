import { Easing, interpolate } from "remotion";

// 0 to 1 over `duration` frames from `start`, easing out, never overshooting
export function progress(frame: number, start: number, duration = 15) {
  return interpolate(frame, [start, start + duration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
}

export function typed(
  text: string,
  frame: number,
  start: number,
  charsPerFrame = 0.7,
) {
  return text.slice(
    0,
    Math.max(0, Math.floor((frame - start) * charsPerFrame)),
  );
}
