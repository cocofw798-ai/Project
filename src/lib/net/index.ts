/**
 * Models for the networking lab: IPv4 subnet maths, layer-by-layer
 * encapsulation, and a TCP conversation where segments can be lost.
 * Pure functions, unit-tested.
 */

/* ---------------- IPv4 subnets ---------------- */

export function parseIPv4(s: string): number | null {
  const parts = s.trim().split(".");
  if (parts.length !== 4) return null;
  let n = 0;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const v = Number(p);
    if (v > 255) return null;
    n = n * 256 + v;
  }
  return n;
}

export function formatIPv4(n: number): string {
  return [24, 16, 8, 0].map((sh) => Math.floor(n / 2 ** sh) % 256).join(".");
}

export function ipBits(n: number): string {
  return n.toString(2).padStart(32, "0");
}

export type SubnetInfo = {
  address: string; prefix: number; mask: string; network: string; broadcast: string;
  firstHost: string | null; lastHost: string | null; totalAddresses: number; usableHosts: number;
  bits: string; isPrivate: boolean; note: string | null;
};

export function maskOf(prefix: number): number {
  return prefix === 0 ? 0 : (2 ** 32 - 2 ** (32 - prefix));
}

export function subnet(ip: string, prefix: number): SubnetInfo | null {
  const n = parseIPv4(ip);
  if (n === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) return null;
  const size = 2 ** (32 - prefix);
  const network = Math.floor(n / size) * size;
  const broadcast = network + size - 1;
  let first: number | null = network + 1, last: number | null = broadcast - 1, usable = size - 2, note: string | null = null;
  if (prefix === 32) { first = network; last = network; usable = 1; note = "A /32 is a single host address."; }
  else if (prefix === 31) { first = network; last = broadcast; usable = 2; note = "A /31 is a special case for point-to-point links: both addresses are usable (RFC 3021)."; }
  return {
    address: formatIPv4(n), prefix, mask: formatIPv4(maskOf(prefix)), network: formatIPv4(network), broadcast: formatIPv4(broadcast),
    firstHost: first === null ? null : formatIPv4(first), lastHost: last === null ? null : formatIPv4(last),
    totalAddresses: size, usableHosts: usable, bits: ipBits(n), isPrivate: isPrivate(n), note,
  };
}

export function isPrivate(n: number): boolean {
  const inRange = (base: string, p: number) => Math.floor(n / 2 ** (32 - p)) === Math.floor((parseIPv4(base) as number) / 2 ** (32 - p));
  return inRange("10.0.0.0", 8) || inRange("172.16.0.0", 12) || inRange("192.168.0.0", 16);
}

/** Do two addresses share the same network under this prefix? */
export function sameSubnet(a: string, b: string, prefix: number): boolean | null {
  const x = parseIPv4(a), y = parseIPv4(b);
  if (x === null || y === null || prefix < 0 || prefix > 32) return null;
  const size = 2 ** (32 - prefix);
  return Math.floor(x / size) === Math.floor(y / size);
}

/* ---------------- Encapsulation ---------------- */

export type Layer = "application" | "transport" | "internet" | "link";
export type Header = { layer: Layer; name: string; fields: [string, string][] };
export type EncapStep = { at: "sender" | "wire" | "receiver"; layer: Layer | null; headers: Header[]; text: string };

export const HEADERS: Header[] = [
  { layer: "link", name: "Ethernet header", fields: [["Destination MAC", "3c:22:fb:10:7a:01 (router)"], ["Source MAC", "a4:83:e7:2b:44:9c (laptop)"], ["Type", "IPv4"]] },
  { layer: "internet", name: "IP header", fields: [["Source IP", "192.168.1.20"], ["Destination IP", "93.184.216.34"], ["TTL", "64"], ["Protocol", "TCP"]] },
  { layer: "transport", name: "TCP header", fields: [["Source port", "51544"], ["Destination port", "443"], ["Sequence no.", "1001"], ["Flags", "ACK, PSH"]] },
];
export const PAYLOAD = "GET /index.html HTTP/1.1  Host: example.org";

/** Every stage of a web request going down the sender's stack, across the wire and up the receiver's. */
export function encapsulationSteps(): EncapStep[] {
  const [eth, ip, tcp] = HEADERS;
  return [
    { at: "sender", layer: "application", headers: [], text: "Application: the browser writes an HTTP request. So far it's just text; nothing says where it's going." },
    { at: "sender", layer: "transport", headers: [tcp], text: "Transport: TCP adds a header with port numbers (443 is HTTPS on the server) and a sequence number, making a segment." },
    { at: "sender", layer: "internet", headers: [ip, tcp], text: "Internet: IP wraps the segment with source and destination IP addresses and a TTL, making a packet." },
    { at: "sender", layer: "link", headers: [eth, ip, tcp], text: "Link: Ethernet wraps the packet in a frame addressed to the next hop (your router's MAC), not the final server." },
    { at: "wire", layer: null, headers: [eth, ip, tcp], text: "On the wire: the frame travels as bits. Each router strips the link header, reads the IP destination, picks the next hop, and builds a new frame for it." },
    { at: "receiver", layer: "link", headers: [ip, tcp], text: "Server link layer: the frame is addressed to it, so it removes the Ethernet header and passes the packet up." },
    { at: "receiver", layer: "internet", headers: [tcp], text: "Server internet layer: the destination IP matches, so IP removes its header and hands the segment to TCP." },
    { at: "receiver", layer: "transport", headers: [], text: "Server transport layer: TCP checks the sequence number, sends an acknowledgement, and delivers the bytes to whatever is listening on port 443." },
    { at: "receiver", layer: "application", headers: [], text: "Server application: the web server reads the HTTP request and prepares a response, which goes back down the same layers." },
  ];
}

/* ---------------- TCP with loss ---------------- */

export type Side = "client" | "server";
export type TcpEvent = {
  /** Index of this transmission in the conversation. */
  n: number;
  /** Stable identity used to choose which transmissions are lost: the label plus which copy it is. */
  key: string;
  from: Side; label: string; sendAt: number; arriveAt: number; lost: boolean; retransmit: boolean; note: string;
};

export type TcpConfig = { segments: number; bytesPerSegment: number; rtt: number; timeout: number; lose: string[] };

/**
 * A simplified TCP conversation: handshake, stop-and-wait data transfer and
 * close. Each transmission has a key (its label and copy number, like
 * "DATA seq=1001 (500 bytes)#2" for the second copy); those listed in `lose` vanish, and
 * the sender retransmits after a timeout. (Real TCP sends many segments at
 * once and is far more elaborate; this keeps one in flight so it's readable.)
 */
export function tcpConversation(cfg: TcpConfig): { events: TcpEvent[]; finishedAt: number; retransmissions: number } {
  const lose = new Set(cfg.lose);
  const events: TcpEvent[] = [];
  const half = cfg.rtt / 2;
  let t = 0, n = 0, retransmissions = 0;
  const copies: Record<string, number> = {};
  const keyOf = (label: string) => `${label}#${(copies[label] = (copies[label] ?? 0) + 1)}`;
  const guardMax = 200;
  /** Send `label` from `from` until it and its reply both get through. */
  const exchange = (from: Side, label: string, reply: string | null, note: string, replyNote: string) => {
    let attempt = 0, duplicate = false;
    while (events.length < guardMax) {
      // A bare ACK is never retransmitted by itself in TCP, so this model doesn't let it be lost.
      const key = keyOf(label);
      const lostReq = reply ? lose.has(key) : false;
      events.push({ n: n++, key, from, label, sendAt: t, arriveAt: t + half, lost: lostReq, retransmit: attempt > 0, note: attempt > 0 ? `No acknowledgement before the timeout, so ${from} sends it again.` : note });
      if (attempt > 0) retransmissions++;
      if (lostReq) { t += cfg.timeout; attempt++; continue; }
      if (!reply) { t += half; return; }
      const replyKey = keyOf(reply);
      const lostReply = lose.has(replyKey);
      events.push({ n: n++, key: replyKey, from: from === "client" ? "server" : "client", label: reply, sendAt: t + half, arriveAt: t + cfg.rtt, lost: lostReply, retransmit: false, note: duplicate ? "The receiver already had this, so it throws the duplicate away and acknowledges again." : replyNote });
      if (lostReply) { t += cfg.timeout; attempt++; duplicate = true; continue; }
      t += cfg.rtt;
      return;
    }
  };
  let seq = 1000;
  exchange("client", "SYN seq=1000", "SYN-ACK seq=5000 ack=1001", "Handshake 1: the client asks to connect and picks a starting sequence number.", "Handshake 2: the server agrees, picks its own sequence number, and acknowledges the client's.");
  exchange("client", "ACK ack=5001", null, "Handshake 3: the client acknowledges. The connection is open.", "");
  seq = 1001;
  for (let i = 0; i < cfg.segments; i++) {
    const end = seq + cfg.bytesPerSegment;
    exchange("client", `DATA seq=${seq} (${cfg.bytesPerSegment} bytes)`, `ACK ack=${end}`, `Data: bytes ${seq}–${end - 1}.`, `The server acknowledges: “next I expect byte ${end}”.`);
    seq = end;
  }
  exchange("client", `FIN seq=${seq}`, `ACK ack=${seq + 1}`, "The client has nothing more to send and starts closing.", "The server acknowledges the close. (It then closes its own side the same way.)");
  return { events, finishedAt: t, retransmissions };
}
