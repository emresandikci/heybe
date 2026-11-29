import type { CSSProperties, ReactNode } from "react";
import {
  ChevronDown,
  Database,
  LayoutGrid,
  Plus,
  ScrollText,
  Search,
  Settings,
  Shield,
} from "lucide-react";
import {
  Badge,
  Button,
  Checkbox,
  Table,
  Td,
  Th,
  inputClass,
} from "@heybejs/ui";
import { Logo } from "./Logo.tsx";

const icon = { size: 15, strokeWidth: 1.75 };

export type Post = {
  id: string;
  title: string;
  status: "draft" | "published";
  views: number;
};

export const posts: Post[] = [
  {
    id: "r8k2m1x0q4a7z3b",
    title: "Hello, Heybe",
    status: "published",
    views: 128,
  },
  {
    id: "t5n9c2w7e1d6u0p",
    title: "Hooks without a build step",
    status: "published",
    views: 64,
  },
  {
    id: "h3v8j4y1l9s2f5k",
    title: "Notes on realtime",
    status: "draft",
    views: 0,
  },
];

const navRow: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  padding: "6px 10px",
  borderRadius: "var(--hb-radius-control)",
  color: "var(--hb-text-muted)",
};
const navActive: CSSProperties = {
  background: "var(--hb-hover)",
  fontWeight: 500,
  color: "var(--hb-text)",
};

function Sidebar() {
  const links = [
    { label: "Collections", icon: <Database {...icon} />, active: true },
    { label: "Superusers", icon: <Shield {...icon} /> },
    { label: "Logs", icon: <ScrollText {...icon} /> },
    { label: "Settings", icon: <Settings {...icon} /> },
  ];
  return (
    <nav
      style={{
        width: 192,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        gap: 2,
        padding: 8,
        borderRight: "1px solid var(--hb-line)",
        background: "var(--hb-glass)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          height: 36,
          padding: "0 8px",
          marginBottom: 8,
        }}
      >
        <Logo />
        <span
          style={{ fontSize: 15, fontWeight: 600, letterSpacing: "-0.01em" }}
        >
          heybe
        </span>
      </div>
      {links.map((l) => (
        <div
          key={l.label}
          style={{ ...navRow, ...(l.active ? navActive : {}) }}
        >
          {l.icon}
          {l.label}
        </div>
      ))}
    </nav>
  );
}

export function Shell({
  height,
  width = 1200,
  sidebar = true,
  children,
}: {
  height: number;
  width?: number;
  sidebar?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        width,
        height,
        overflow: "hidden",
        background: "var(--hb-bg)",
        color: "var(--hb-text)",
        fontSize: 14,
      }}
    >
      {sidebar && <Sidebar />}
      <div
        style={{
          display: "flex",
          flex: 1,
          flexDirection: "column",
          minWidth: 0,
        }}
      >
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            height: 44,
            padding: "0 16px",
            borderBottom: "1px solid var(--hb-line)",
          }}
        >
          <Button
            variant="ghost"
            size="sm"
            icon={<ChevronDown {...icon} className="order-1" />}
          >
            admin@example.com
          </Button>
        </header>
        <main
          style={{
            display: "flex",
            flex: 1,
            flexDirection: "column",
            padding: 16,
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}

export function CollectionsLayout({
  names,
  active,
  children,
}: {
  names: string[];
  active?: string;
  children: ReactNode;
}) {
  const row: CSSProperties = {
    ...navRow,
    color: "var(--hb-text)",
    padding: "6px 8px",
  };
  return (
    <div style={{ display: "flex", gap: 24, flex: 1 }}>
      <nav
        style={{
          width: 224,
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          gap: 12,
        }}
      >
        <div style={{ position: "relative" }}>
          <Search
            {...icon}
            style={{
              position: "absolute",
              top: "50%",
              left: 10,
              transform: "translateY(-50%)",
              color: "var(--hb-text-faint)",
            }}
          />
          <input
            readOnly
            placeholder="Search collections"
            className={inputClass}
            style={{ paddingLeft: 32 }}
          />
        </div>
        <div style={row}>
          <LayoutGrid {...icon} style={{ color: "var(--hb-text-muted)" }} />
          Overview
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {names.map((name) => (
            <div
              key={name}
              style={{ ...row, ...(name === active ? navActive : {}) }}
            >
              <Database {...icon} style={{ color: "var(--hb-text-muted)" }} />
              {name}
            </div>
          ))}
        </div>
        <Button
          variant="ghost"
          icon={<Plus {...icon} />}
          style={{ justifyContent: "flex-start" }}
        >
          New collection
        </Button>
      </nav>
      <div style={{ flex: 1, minWidth: 0 }}>{children}</div>
    </div>
  );
}

export function PageHeader({
  collection,
  actions,
}: {
  collection: string;
  actions?: ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 16,
      }}
    >
      <h1 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>
        <span style={{ color: "var(--hb-text-muted)" }}>Collections / </span>
        {collection}
      </h1>
      <div style={{ display: "flex", gap: 8 }}>{actions}</div>
    </div>
  );
}

export function PostsTable({
  rows,
  highlightId,
  highlight = 0,
}: {
  rows: Post[];
  highlightId?: string;
  highlight?: number;
}) {
  return (
    <div
      style={{
        overflow: "hidden",
        border: "1px solid var(--hb-line)",
        borderRadius: "var(--hb-radius)",
        background: "var(--hb-surface)",
      }}
    >
      <Table caption="posts">
        <thead>
          <tr>
            <Th>
              <Checkbox label="Select all" hideLabel readOnly />
            </Th>
            <Th>id</Th>
            <Th>title</Th>
            <Th>status</Th>
            <Th align="right">views</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr
              key={p.id}
              style={
                p.id === highlightId
                  ? {
                      background: `color-mix(in srgb, var(--hb-accent) ${Math.round(highlight * 14)}%, transparent)`,
                    }
                  : undefined
              }
            >
              <Td>
                <Checkbox label={`Select ${p.title}`} hideLabel readOnly />
              </Td>
              <Td>
                <span
                  style={{ fontFamily: "var(--hb-font-mono)", fontSize: 13 }}
                >
                  {p.id}
                </span>
              </Td>
              <Td>{p.title}</Td>
              <Td>
                <Badge tone={p.status === "published" ? "success" : "neutral"}>
                  {p.status}
                </Badge>
              </Td>
              <Td align="right">{String(p.views)}</Td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

export function BrowserFrame({
  width,
  height,
  scale,
  children,
}: {
  width: number;
  height: number;
  scale: number;
  children: ReactNode;
}) {
  const chrome = 40;
  return (
    <div
      style={{
        width: width * scale,
        height: (height + chrome) * scale,
        overflow: "hidden",
        border: "1px solid var(--hb-line-strong)",
        borderRadius: 12,
        background: "var(--hb-surface)",
        boxShadow: "var(--hb-shadow-overlay)",
      }}
    >
      <div
        style={{
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          width,
          height: height + chrome,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            height: chrome,
            padding: "0 14px",
            borderBottom: "1px solid var(--hb-line)",
            background: "var(--hb-surface)",
          }}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              style={{
                width: 10,
                height: 10,
                borderRadius: 5,
                background: "var(--hb-line-strong)",
              }}
            />
          ))}
          <span
            style={{
              marginLeft: 12,
              padding: "3px 14px",
              borderRadius: 7,
              background: "var(--hb-bg)",
              color: "var(--hb-text-muted)",
              fontSize: 12.5,
            }}
          >
            127.0.0.1:8090/_/
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}
