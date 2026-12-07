"use client";
import Link from "next/link";
import { useState } from "react";
import { AlgorithmsLab } from "@/components/labs/AlgorithmsLab";
import { DataStructuresLab } from "@/components/labs/DataStructuresLab";
import { LogicLab } from "@/components/labs/LogicLab";
import { ArchitectureLab } from "@/components/labs/ArchitectureLab";
import { NetworkingLab } from "@/components/labs/NetworkingLab";
import { OsLab } from "@/components/labs/OsLab";
import { useTutorContext } from "@/components/tutor/context";
import { cx } from "@/components/ui";

const TABS = {
  "data-structures": ["Stack & queue", "Linked list", "Binary search tree", "Heap", "Hash table"],
  algorithms: ["Sorting", "Compare", "Searching", "Graph traversal"],
  logic: ["Gates", "Truth tables", "Circuit builder", "Flip-flop"],
  architecture: ["CPU", "Number formats", "Cache"],
  "operating-systems": ["CPU scheduling", "Page replacement", "Race condition"],
  networking: ["Subnets", "Encapsulation", "TCP"],
} as const;

export function LabView({ lab, title }: { lab: keyof typeof TABS; title: string }) {
  const [tab, setTab] = useState(0);
  const tabs = TABS[lab];
  useTutorContext({ page: `${title} — ${tabs[tab]}` });
  return (
    <div className="fade-in">
      <nav aria-label="Breadcrumb" className="mb-2 text-xs text-subtle"><Link href="/labs" className="hover:underline">Labs</Link> / {title}</nav>
      <h1 className="h-page">{title}</h1>
      <div className="scroll-hint mt-5 mb-5 flex gap-1.5 overflow-x-auto border-b border-border" role="tablist">
        {tabs.map((t, i) => (
          <button key={t} role="tab" aria-selected={tab === i} onClick={() => setTab(i)}
            className={cx("-mb-px shrink-0 border-b-2 px-3 py-2 text-sm", tab === i ? "border-accent font-medium text-fg" : "border-transparent text-muted hover:text-fg")}>{t}</button>
        ))}
      </div>
      <div role="tabpanel" className="rounded-xl border border-border bg-surface p-4 sm:p-5">
        {lab === "data-structures" && <DataStructuresLab tab={tab} />}
        {lab === "algorithms" && <AlgorithmsLab tab={tab} />}
        {lab === "logic" && <LogicLab tab={tab} />}
        {lab === "architecture" && <ArchitectureLab tab={tab} />}
        {lab === "operating-systems" && <OsLab tab={tab} />}
        {lab === "networking" && <NetworkingLab tab={tab} />}
      </div>
    </div>
  );
}
