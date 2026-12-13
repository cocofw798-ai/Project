import Link from "next/link";
import { PageHeader, Tag } from "@/components/ui";

export const metadata = { title: "Labs" };

const LABS = [
  { id: "data-structures", title: "Data structures", desc: "Stacks, queues, linked lists, binary search trees, heaps and hash tables. Operate on them and see what each operation costs.", ready: true },
  { id: "algorithms", title: "Algorithms", desc: "Step through five sorting algorithms, linear and binary search, and BFS/DFS. Compare two algorithms on the same input.", ready: true },
  { id: "logic", title: "Digital logic", desc: "Gates, truth tables for any expression, a circuit builder and a D flip-flop timing demo.", ready: true },
  { id: "architecture", title: "Computer architecture", desc: "Program a small 8-bit CPU and step through fetch, decode and execute. Flip bits in two's complement, and watch a cache hit and miss.", ready: true },
  { id: "operating-systems", title: "Operating systems", desc: "Compare five CPU schedulers on your own workload, replay page replacement (FIFO, LRU, optimal), and cause a race condition yourself.", ready: true },
  { id: "networking", title: "Networking", desc: "Work out subnets bit by bit, follow a request through the network layers, and drop TCP segments to see them retransmitted.", ready: true },
];
const PLANNED = [
  { title: "Security sandbox", desc: "Intentionally vulnerable, isolated practice targets. Needs a server-side sandbox, so it is not offered in the browser." },
];

export default function LabsPage() {
  return (
    <div className="fade-in">
      <PageHeader eyebrow="Labs" title="Experiment">Hands-on simulators driven by the real algorithms, never canned animations.</PageHeader>
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2 xl:grid-cols-3">
        {LABS.map((l) => (
          <li key={l.id}>
            <Link href={`/labs/${l.id}`} className="block h-full rounded-xl border border-border bg-surface p-5 transition-colors hover:border-border-strong">
              <h2 className="h-sub">{l.title}</h2>
              <p className="mt-1.5 text-sm text-muted">{l.desc}</p>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="h-section mt-10">Planned labs</h2>
      <ul className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
        {PLANNED.map((p) => (
          <li key={p.title} className="rounded-xl border border-dashed border-border p-4">
            <div className="flex items-center gap-2"><h3 className="font-medium">{p.title}</h3><Tag>Not built yet</Tag></div>
            <p className="mt-1 text-sm text-muted">{p.desc}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
