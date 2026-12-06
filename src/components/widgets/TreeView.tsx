"use client";
import { bstLayout, type BstNode } from "@/lib/ds";
import { cx } from "@/components/ui";

export function TreeView({ root, highlight = [], found }: { root: BstNode | null; highlight?: number[]; found?: number | null }) {
  const nodes = bstLayout(root);
  if (!nodes.length) return <p className="grid h-32 place-items-center text-sm text-subtle">The tree is empty.</p>;
  const cols = nodes.length;
  const depth = Math.max(...nodes.map((n) => n.y)) + 1;
  const W = Math.max(280, cols * 44), H = depth * 56 + 20;
  const px = (x: number) => 22 + (x * (W - 44)) / Math.max(1, cols - 1);
  const py = (y: number) => 24 + y * 56;
  const hl = new Set(highlight);
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="mx-auto block" role="img" aria-label={`Binary search tree with ${cols} nodes and height ${depth}`}>
        {nodes.map((n) => n.parent && <line key={`e${n.v}`} x1={px(n.parent.x)} y1={py(n.parent.y)} x2={px(n.x)} y2={py(n.y)} stroke="var(--border-strong)" strokeWidth={1.5} />)}
        {nodes.map((n) => (
          <g key={n.v}>
            <circle cx={px(n.x)} cy={py(n.y)} r={17} className={cx("transition-colors", found === n.v ? "fill-[var(--success)]" : hl.has(n.v) ? "fill-[var(--accent)]" : "fill-[var(--surface-3)]")} stroke="var(--border-strong)" />
            <text x={px(n.x)} y={py(n.y) + 4.5} textAnchor="middle" className={cx("font-mono text-[12px]", found === n.v || hl.has(n.v) ? "fill-[var(--bg)]" : "fill-[var(--text)]")}>{n.v}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}
