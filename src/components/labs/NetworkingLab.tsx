"use client";
import { useState } from "react";
import { recordLabUse } from "@/lib/actions";
import { PAYLOAD, encapsulationSteps, sameSubnet, subnet, tcpConversation, type Header, type Layer } from "@/lib/net";
import { Button, cx } from "@/components/ui";

const field = "h-8 min-w-0 max-w-full rounded-lg border border-border bg-surface-2 px-2 text-sm";

export function NetworkingLab({ tab }: { tab: number }) {
  if (tab === 0) return <Subnets />;
  if (tab === 1) return <Encapsulation />;
  return <Tcp />;
}

/* ---------------- Subnets ---------------- */

function Subnets() {
  const [ip, setIp] = useState("192.168.5.77");
  const [prefix, setPrefix] = useState(26);
  const [other, setOther] = useState("192.168.5.130");
  const info = subnet(ip, prefix);
  const same = sameSubnet(ip, other, prefix);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 text-sm">
        <label className="block">Address
          <input value={ip} onChange={(e) => { setIp(e.target.value); recordLabUse("net:subnet"); }} className={cx(field, "mt-1 block w-40 font-mono")} aria-invalid={!info} />
        </label>
        <label className="block">Prefix length: /{prefix}
          <input type="range" min={0} max={32} value={prefix} onChange={(e) => { setPrefix(Number(e.target.value)); recordLabUse("net:subnet"); }} className="mt-1 block w-full max-w-56 accent-[var(--accent)]" aria-label="Prefix length" />
        </label>
      </div>
      {!info ? <p role="alert" className="text-sm text-warning">That isn’t a valid IPv4 address: four numbers from 0 to 255, separated by dots.</p> : (
        <>
          <div className="overflow-x-auto">
            <div className="flex gap-1 font-mono text-sm" aria-label={`Address bits: the first ${prefix} are the network part`}>
              {[0, 1, 2, 3].map((o) => (
                <div key={o} className="flex gap-px">
                  {info.bits.slice(o * 8, o * 8 + 8).split("").map((b, k) => {
                    const i = o * 8 + k;
                    return <span key={k} className={cx("flex h-8 w-5 items-center justify-center rounded-sm", i < prefix ? "bg-accent text-accent-contrast" : "bg-surface-3")}>{b}</span>;
                  })}
                </div>
              ))}
            </div>
            <p className="mt-1 text-xs text-muted"><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-accent align-middle" />network part ({prefix} bits) · <span className="mx-1 inline-block h-2.5 w-2.5 rounded-sm bg-surface-3 align-middle" />host part ({32 - prefix} bits)</p>
          </div>
          <dl className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-3">
            {[
              ["Subnet mask", info.mask], ["Network address", info.network], ["Broadcast address", info.broadcast],
              ["First usable host", info.firstHost ?? "—"], ["Last usable host", info.lastHost ?? "—"], ["Usable hosts", info.usableHosts.toLocaleString()],
            ].map(([k, v]) => <div key={k} className="rounded-lg bg-surface-2 p-3"><dt className="text-xs text-muted">{k}</dt><dd className="font-mono">{v}</dd></div>)}
          </dl>
          <p className="text-xs text-muted">2^{32 - prefix} = {info.totalAddresses.toLocaleString()} addresses{prefix < 31 ? ", minus the network and broadcast addresses" : ""}. {info.note} {info.isPrivate ? "This is a private address: it works inside a local network but isn't routed on the public Internet." : "This is not in a private range."}</p>
          <label className="block text-sm">Is this other address on the same subnet?
            <input value={other} onChange={(e) => setOther(e.target.value)} className={cx(field, "mt-1 block w-40 font-mono")} />
          </label>
          {same !== null && <p className={cx("text-sm", same ? "text-success" : "text-warning")}>{same ? `Yes: both start ${info.network.split(".").slice(0, Math.ceil(prefix / 8) || 1).join(".")}… in the first ${prefix} bits, so they talk directly.` : "No: they differ within the network bits, so traffic between them must go through a router."}</p>}
        </>
      )}
    </div>
  );
}

/* ---------------- Encapsulation ---------------- */

const LAYERS: Layer[] = ["application", "transport", "internet", "link"];
const LAYER_COLOR: Record<Layer, string> = { application: "var(--secondary)", transport: "#6d4fd6", internet: "#b7791f", link: "var(--accent)" };

function Encapsulation() {
  const steps = encapsulationSteps();
  const [i, setI] = useState(0);
  const st = steps[i];
  const go = (n: number) => { recordLabUse("net:encap"); setI(Math.max(0, Math.min(steps.length - 1, n))); };
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Follow a web request from a laptop to a server. Each layer on the way down adds its own header; each layer on the way up removes one.</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button className="h-8 text-xs" disabled={i === 0} onClick={() => go(i - 1)}>← Back</Button>
        <Button variant="primary" className="h-8 text-xs" disabled={i === steps.length - 1} onClick={() => go(i + 1)}>Next →</Button>
        <span className="text-xs text-muted">Step {i + 1} of {steps.length}</span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[1fr_auto_1fr]">
        {(["sender", "receiver"] as const).map((side, k) => (
          <div key={side} className={cx(k === 1 && "md:order-3")}>
            <p className="mb-1 text-sm font-medium">{side === "sender" ? "Laptop (sender)" : "Server (receiver)"}</p>
            <ol className="space-y-1">
              {LAYERS.map((l) => (
                <li key={l} className={cx("rounded-md border px-3 py-1.5 text-sm capitalize", st.at === side && st.layer === l ? "border-accent bg-accent-soft font-medium" : "border-border text-muted")}>
                  <span className="mr-2 inline-block h-2 w-2 rounded-full align-middle" style={{ background: LAYER_COLOR[l] }} />{l}
                </li>
              ))}
            </ol>
          </div>
        ))}
        <div className="flex items-center justify-center md:order-2">
          <span className={cx("rounded-full px-3 py-1 text-xs", st.at === "wire" ? "bg-accent text-accent-contrast" : "bg-surface-2 text-muted")}>{st.at === "wire" ? "on the wire → routers →" : "network"}</span>
        </div>
      </div>
      <Packet headers={st.headers} />
      <p aria-live="polite" className="rounded-lg bg-surface-2 p-3 text-sm">{st.text}</p>
    </div>
  );
}

function Packet({ headers }: { headers: Header[] }) {
  const unit = headers.length === 3 ? "Frame" : headers.length === 2 ? "Packet" : headers.length === 1 ? "Segment" : "Message";
  return (
    <figure>
      <figcaption className="mb-1 text-xs text-muted">What’s being passed along: a <strong>{unit.toLowerCase()}</strong></figcaption>
      <div className="flex flex-wrap items-stretch gap-1 font-mono text-xs">
        {headers.map((h) => (
          <div key={h.name} className="min-w-[9rem] flex-1 rounded-md border-2 p-2" style={{ borderColor: LAYER_COLOR[h.layer] }}>
            <p className="mb-1 font-sans text-xs font-semibold">{h.name}</p>
            {h.fields.map(([k, v]) => <p key={k} className="truncate"><span className="text-subtle">{k}:</span> {v}</p>)}
          </div>
        ))}
        <div className="min-w-[10rem] flex-[1.5] rounded-md border-2 p-2" style={{ borderColor: LAYER_COLOR.application }}>
          <p className="mb-1 font-sans text-xs font-semibold">Application data (HTTP)</p>
          <p className="break-words">{PAYLOAD}</p>
        </div>
      </div>
    </figure>
  );
}

/* ---------------- TCP ---------------- */

function Tcp() {
  const [segments, setSegments] = useState(2);
  const [lose, setLose] = useState<string[]>([]);
  const cfg = { segments, bytesPerSegment: 500, rtt: 2, timeout: 5, lose };
  const r = tcpConversation(cfg);
  const clean = tcpConversation({ ...cfg, lose: [] });
  const [sel, setSel] = useState<string | null>(null);
  const toggle = (k: string) => { recordLabUse("net:tcp"); setLose((l) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k])); setSel(k); };
  const rowH = 64, top = 34, W = 620, cx0 = 120, cx1 = W - 70;
  const height = top + r.finishedAt * rowH / 2 + 20;
  const y = (t: number) => top + (t * rowH) / 2;
  const selected = r.events.find((e) => e.key === sel) ?? null;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">A connection opens with a three-way handshake, sends data, and closes. <strong>Click any arrow to lose that segment</strong> in the network and watch TCP recover. (Simplified: one segment in flight at a time; a lone ACK can’t be lost here because real TCP never resends one by itself.)</p>
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="flex items-center gap-2 text-xs text-muted">Data segments {segments}
          <input type="range" min={1} max={4} value={segments} onChange={(e) => { setSegments(Number(e.target.value)); setLose([]); setSel(null); }} className="w-24 accent-[var(--accent)]" aria-label="Number of data segments" />
        </label>
        <Button className="h-8 text-xs" disabled={!lose.length} onClick={() => { setLose([]); setSel(null); }}>Deliver everything</Button>
        <span className="text-xs text-muted">Round trip 2 ticks · retransmission timeout 5 ticks</span>
      </div>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${height}`} className="block w-full min-w-[520px] max-w-2xl" role="img" aria-label={`Sequence diagram with ${r.events.length} transmissions, ${r.retransmissions} retransmitted.`}>
          <text x={cx0} y={16} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--text)">Client</text>
          <text x={cx1} y={16} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--text)">Server</text>
          {Array.from({ length: r.finishedAt + 1 }, (_, t) => (
            <g key={t}><line x1={34} x2={cx0 - 8} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeDasharray="2 3" /><text x={28} y={y(t) + 3} textAnchor="end" fontSize={9} fill="var(--text-muted)">t={t}</text></g>
          ))}
          {r.events.filter((e) => e.retransmit).map((e) => {
            const first = r.events.find((o) => o.label === e.label && o.lost && o.sendAt < e.sendAt);
            if (!first) return null;
            const x = e.from === "client" ? cx0 - 6 : cx1 + 6;
            return (
              <g key={`t${e.n}`}>
                <line x1={x} x2={x} y1={y(first.sendAt)} y2={y(e.sendAt)} stroke="var(--warning)" strokeWidth={3} strokeDasharray="1 3" strokeLinecap="round" />
                <text x={e.from === "client" ? x - 4 : x + 4} y={(y(first.sendAt) + y(e.sendAt)) / 2} textAnchor={e.from === "client" ? "end" : "start"} fontSize={9} fill="var(--warning)">timeout</text>
              </g>
            );
          })}
          <line x1={cx0} y1={top - 4} x2={cx0} y2={height - 8} stroke="var(--border-strong)" />
          <line x1={cx1} y1={top - 4} x2={cx1} y2={height - 8} stroke="var(--border-strong)" />
          {r.events.map((e) => {
            const x1 = e.from === "client" ? cx0 : cx1, x2 = e.from === "client" ? cx1 : cx0;
            const y1 = y(e.sendAt), y2 = y(e.arriveAt);
            const endX = e.lost ? x1 + (x2 - x1) * 0.55 : x2, endY = e.lost ? y1 + (y2 - y1) * 0.55 : y2;
            const canLose = !/^ACK ack=5001$/.test(e.label);
            const stroke = e.lost ? "var(--warning)" : e.retransmit ? "#6d4fd6" : e.from === "client" ? "var(--accent)" : "var(--secondary)";
            return (
              <g key={e.n} className="seq-arrow" onClick={canLose ? () => toggle(e.key) : undefined} style={{ cursor: canLose ? "pointer" : "default" }} role={canLose ? "button" : undefined}
                aria-label={canLose ? `${e.label}. ${e.lost ? "Lost; click to deliver it" : "Click to lose it"}.` : undefined} tabIndex={canLose ? 0 : undefined}
                onKeyDown={canLose ? (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggle(e.key); } } : undefined}>
                <line className="seq-hit" x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={14} strokeLinecap="round" />
                <line x1={x1} y1={y1} x2={endX} y2={endY} stroke={stroke} strokeWidth={sel === e.key ? 3 : 2} strokeDasharray={e.retransmit ? "5 3" : undefined} />
                {e.lost ? <text x={endX} y={endY + 4} textAnchor="middle" fontSize={14} fontWeight={700} fill="var(--warning)">✕</text>
                  : <circle cx={endX} cy={endY} r={3} fill={stroke} />}
                <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 6} textAnchor="middle" fontSize={11} fill="var(--text)" fontFamily="var(--font-mono, monospace)"
                  transform={`rotate(${(Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI + (x2 < x1 ? 180 : 0)} ${(x1 + x2) / 2} ${(y1 + y2) / 2})`}>{e.label}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="text-sm">Finished at tick <strong>{r.finishedAt}</strong>{r.retransmissions > 0 ? <> instead of {clean.finishedAt}: {r.retransmissions} retransmission{r.retransmissions === 1 ? "" : "s"}, each after waiting out the timeout.</> : <>, with nothing lost.</>}</p>
      {selected && <p aria-live="polite" className="rounded-lg bg-surface-2 p-3 text-sm"><strong className="font-mono">{selected.label}</strong>: {selected.lost ? "lost in the network. The sender hears nothing back, waits for its timer to expire, then sends again." : selected.note}</p>}
      <p className="text-xs text-muted">Key: <span className="text-accent-text">client →</span> · <span className="text-secondary">← server</span> · <span style={{ color: "#6d4fd6" }}>dashed = retransmission</span> · <span className="text-warning">✕ = lost</span></p>
    </div>
  );
}
