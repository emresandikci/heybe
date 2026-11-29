import { Layout as BaseLayout } from "@rspress/core/theme-original";
import { withBase } from "@rspress/core/runtime";

export * from "@rspress/core/theme-original";

function DemoVideo() {
  return (
    <div className="hb-demo">
      <video
        src={withBase("/demo.mp4")}
        poster={withBase("/demo-poster.png")}
        autoPlay
        muted
        loop
        playsInline
        controls
        aria-label="Heybe demo: starting the server, creating a collection, writing a hook and querying records"
      />
    </div>
  );
}

export function Layout() {
  return <BaseLayout afterHero={<DemoVideo />} />;
}
