import { Composition } from "remotion";
import { Demo, DEMO_FRAMES } from "./scenes/Demo.tsx";
import { SocialPreview } from "./scenes/SocialPreview.tsx";
import "./setup.ts";

export function Root() {
  return (
    <>
      <Composition
        id="Demo"
        component={Demo}
        durationInFrames={DEMO_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="SocialPreview"
        component={SocialPreview}
        durationInFrames={1}
        fps={30}
        width={1280}
        height={640}
      />
    </>
  );
}
