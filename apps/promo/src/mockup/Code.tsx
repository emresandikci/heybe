import type { ReactNode } from "react";

const TOKEN =
  /(\/\/.*)|("[^"]*"|`[^`]*`)|\b(import|from|class|extends|async|await|return|const|export|default)\b|\b(\d+)\b/g;

function highlight(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of line.matchAll(TOKEN)) {
    if (m.index > last) out.push(line.slice(last, m.index));
    const color = m[1]
      ? "--cm-comment"
      : m[2]
        ? "--cm-string"
        : m[3]
          ? "--cm-keyword"
          : "--cm-number";
    out.push(
      <span key={m.index} style={{ color: `var(${color})` }}>
        {m[0]}
      </span>,
    );
    last = m.index + m[0].length;
  }
  out.push(line.slice(last));
  return out;
}

export function Code({
  text,
  fontSize,
  caret,
}: {
  text: string;
  fontSize: number;
  caret?: boolean;
}) {
  const lines = text.split("\n");
  return (
    <pre
      style={{
        margin: 0,
        fontFamily: "var(--hb-font-mono)",
        fontSize,
        lineHeight: 1.55,
        color: "var(--hb-text)",
      }}
    >
      {lines.map((line, i) => (
        <div key={i} style={{ display: "flex", whiteSpace: "pre" }}>
          <span
            style={{
              width: fontSize * 2.4,
              color: "var(--hb-text-faint)",
              userSelect: "none",
            }}
          >
            {i + 1}
          </span>
          <span>
            {highlight(line)}
            {caret && i === lines.length - 1 && (
              <span
                style={{
                  borderLeft: "2px solid var(--hb-accent)",
                  marginLeft: 1,
                }}
              />
            )}
          </span>
        </div>
      ))}
    </pre>
  );
}
