import type { CSSProperties } from "react";
import { useCurrentFrame } from "remotion";
import { X } from "lucide-react";
import { Button, EmptyState, Select, TextField } from "@heybejs/ui";
import {
  BrowserFrame,
  CollectionsLayout,
  PageHeader,
  PostsTable,
  Shell,
} from "../mockup/Dashboard.tsx";
import { progress, typed } from "../mockup/motion.ts";
import { Scene } from "../mockup/Scene.tsx";

const fields = [
  { name: "title", type: "text", label: "Plain text" },
  { name: "status", type: "select", label: "Select" },
  { name: "views", type: "number", label: "Number" },
];

const HEIGHT = 510;
const CREATED_AT = 140;

function NewCollectionPanel({ frame }: { frame: number }) {
  const enter = progress(frame, 30, 16) * (1 - progress(frame, CREATED_AT, 10));
  const style: CSSProperties = {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    width: 480,
    display: "flex",
    flexDirection: "column",
    background: "var(--hb-surface-raised)",
    borderLeft: "1px solid var(--hb-line)",
    boxShadow: "var(--hb-shadow-overlay)",
    transform: `translateX(${(1 - enter) * 40}px)`,
  };
  return (
    <>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "var(--hb-scrim)",
          opacity: enter,
        }}
      />
      <div style={{ ...style, opacity: enter }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 12px 12px 16px",
            borderBottom: "1px solid var(--hb-line)",
          }}
        >
          <span style={{ fontSize: 16, fontWeight: 600 }}>New collection</span>
          <X
            size={15}
            strokeWidth={1.75}
            style={{ margin: 8, color: "var(--hb-text-muted)" }}
          />
        </div>
        <div
          style={{
            flex: 1,
            padding: 16,
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <TextField
            label="Name"
            readOnly
            value={typed("posts", frame, 44, 0.25)}
          />
          <span style={{ fontWeight: 500 }}>Fields</span>
          {fields.map((f, i) => (
            <div
              key={f.name}
              style={{
                display: "flex",
                gap: 8,
                opacity: progress(frame, 60 + i * 12, 12),
                padding: 8,
                border: "1px solid var(--hb-line)",
                borderRadius: "var(--hb-radius)",
              }}
            >
              <div style={{ flex: 1 }}>
                <TextField label="Field name" readOnly value={f.name} />
              </div>
              <div style={{ flex: 1 }}>
                <Select label="Type" value={f.type} onChange={() => {}}>
                  <option value={f.type}>{f.label}</option>
                </Select>
              </div>
            </div>
          ))}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 8,
            padding: 16,
            borderTop: "1px solid var(--hb-line)",
          }}
        >
          <Button>Cancel</Button>
          <Button
            variant="primary"
            style={
              frame >= CREATED_AT - 6
                ? { background: "var(--hb-accent-hover)" }
                : undefined
            }
          >
            Create collection
          </Button>
        </div>
      </div>
    </>
  );
}

export function CreateCollection() {
  const frame = useCurrentFrame();
  const created = frame >= CREATED_AT;
  return (
    <Scene caption="Create a collection in the dashboard.">
      <BrowserFrame width={1000} height={HEIGHT} scale={1.65}>
        <Shell width={1000} height={HEIGHT}>
          <CollectionsLayout names={created ? ["posts"] : []} active="posts">
            {created ? (
              <>
                <PageHeader
                  collection="posts"
                  actions={
                    <>
                      <Button>API preview</Button>
                      <Button variant="primary">New record</Button>
                    </>
                  }
                />
                <PostsTable rows={[]} />
              </>
            ) : (
              <EmptyState title="No collections yet">
                <Button
                  variant="primary"
                  style={
                    frame >= 22
                      ? { background: "var(--hb-accent-hover)" }
                      : undefined
                  }
                >
                  New collection
                </Button>
              </EmptyState>
            )}
          </CollectionsLayout>
          {frame >= 30 && frame < CREATED_AT + 10 && (
            <NewCollectionPanel frame={frame} />
          )}
        </Shell>
      </BrowserFrame>
    </Scene>
  );
}
