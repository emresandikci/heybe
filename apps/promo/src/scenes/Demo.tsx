import { AbsoluteFill, Sequence } from "remotion";
import { Client } from "./Client.tsx";
import { CreateCollection } from "./CreateCollection.tsx";
import { Editor } from "./Editor.tsx";
import { EndCard } from "./EndCard.tsx";
import { Terminal } from "./Terminal.tsx";

const scenes = [
  { Component: Terminal, frames: 135 },
  { Component: CreateCollection, frames: 165 },
  { Component: Editor, frames: 120 },
  { Component: Client, frames: 120 },
  { Component: EndCard, frames: 60 },
];

export const DEMO_FRAMES = scenes.reduce((sum, s) => sum + s.frames, 0);

export function Demo() {
  let from = 0;
  return (
    <AbsoluteFill style={{ background: "var(--hb-bg)" }}>
      {scenes.map(({ Component, frames }) => {
        const start = from;
        from += frames;
        return (
          <Sequence key={Component.name} from={start} durationInFrames={frames}>
            <Component />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
}
