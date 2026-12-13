import katex from "katex";
import { Fragment, type ReactNode } from "react";

/**
 * A deliberately small Markdown subset for lesson content: paragraphs, ### headings,
 * lists, block quotes, tables, fenced code, `code`, **bold**, *italic*, links, and LaTeX via
 * $inline$ and $$display$$ (rendered with KaTeX). Content is authored by us, but
 * output is still built as React nodes — no raw HTML from content is injected
 * except KaTeX's own escaped output.
 */

function TeX({ src, display }: { src: string; display: boolean }) {
  const html = katex.renderToString(src, { displayMode: display, throwOnError: false, output: "htmlAndMathml" });
  return display
    ? <div className="katex-block my-3 overflow-x-auto py-1 text-center" dangerouslySetInnerHTML={{ __html: html }} />
    : <span dangerouslySetInnerHTML={{ __html: html }} />;
}

let k = 0;
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  // order matters: code first so its content is not parsed further
  const re = /(`[^`]+`)|(\$[^$\n]+\$)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const tok = m[0];
    if (m[1]) out.push(<code key={k++}>{tok.slice(1, -1)}</code>);
    else if (m[2]) out.push(<TeX key={k++} src={tok.slice(1, -1)} display={false} />);
    else if (m[3]) out.push(<strong key={k++}>{inline(tok.slice(2, -2))}</strong>);
    else if (m[4]) out.push(<em key={k++}>{inline(tok.slice(1, -1))}</em>);
    else if (m[5]) {
      const [, label, href] = /\[([^\]]+)\]\(([^)]+)\)/.exec(tok)!;
      const safe = /^(https?:|\/)/.test(href) ? href : "#";
      out.push(<a key={k++} href={safe} className="text-accent-text underline" target={safe.startsWith("http") ? "_blank" : undefined} rel="noreferrer">{label}</a>);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Inline({ text }: { text: string }) {
  return <>{inline(text)}</>;
}

export function Markdown({ md, className = "prose-lesson" }: { md: string; className?: string }) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (line.trim().startsWith("```")) {
      // Fenced code: shown exactly as written, scrolling sideways rather than widening the page.
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) buf.push(lines[i++]);
      i++;
      blocks.push(<pre key={k++} className="my-3 overflow-x-auto rounded-lg bg-surface-2 px-3 py-2.5 font-mono text-sm leading-relaxed"><code>{buf.join("\n")}</code></pre>);
      continue;
    }
    if (line.trim().startsWith("$$")) {
      let src = line.trim().slice(2);
      if (src.endsWith("$$")) { src = src.slice(0, -2); i++; }
      else {
        i++;
        while (i < lines.length && !lines[i].trim().endsWith("$$")) src += "\n" + lines[i++];
        if (i < lines.length) src += "\n" + lines[i++].trim().slice(0, -2);
      }
      blocks.push(<TeX key={k++} src={src.trim()} display />);
      continue;
    }
    if (line.startsWith("### ")) { blocks.push(<h3 key={k++}>{inline(line.slice(4))}</h3>); i++; continue; }
    if (line.startsWith("> ")) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].startsWith("> ")) buf.push(lines[i++].slice(2));
      blocks.push(<blockquote key={k++} className="my-3 border-l-2 border-accent pl-4 text-fg/90 italic">{inline(buf.join(" "))}</blockquote>);
      continue;
    }
    if (line.trim().startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        // "\|" is a pipe inside a cell (as in `reg \|= mask`), not a column break.
        const cells = lines[i].trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
        if (!cells.every((c) => /^:?-+:?$/.test(c))) rows.push(cells);
        i++;
      }
      const [head, ...body] = rows;
      blocks.push(
        <div key={k++} className="scroll-hint my-3 overflow-x-auto">
          <table className="min-w-[60%] border-collapse text-sm">
            <thead><tr>{head.map((c, j) => <th key={j} className="border-b border-border-strong px-3 py-1.5 text-left font-semibold">{inline(c)}</th>)}</tr></thead>
            <tbody>{body.map((r, ri) => <tr key={ri}>{r.map((c, j) => <td key={j} className="border-b border-border px-3 py-1.5">{inline(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }
    if (/^(- |\d+\. )/.test(line)) {
      const ordered = /^\d+\. /.test(line);
      const items: string[] = [];
      while (i < lines.length && /^(- |\d+\. )/.test(lines[i])) items.push(lines[i++].replace(/^(- |\d+\. )/, ""));
      const L = ordered ? "ol" : "ul";
      blocks.push(<L key={k++}>{items.map((it, j) => <li key={j}>{inline(it)}</li>)}</L>);
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^(### |> |- |\d+\. |\||\$\$|```)/.test(lines[i].trim())) para.push(lines[i++]);
    blocks.push(<p key={k++}>{para.map((p, j) => <Fragment key={j}>{j > 0 && <br />}{inline(p)}</Fragment>)}</p>);
  }
  return <div className={className}>{blocks}</div>;
}
