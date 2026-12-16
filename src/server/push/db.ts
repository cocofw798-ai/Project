import "server-only";
import * as webpush from "web-push";
import { sqlPool } from "@/server/board/db";
import { dueNote, type PushSub, type SubInfo } from "./logic";

/**
 * Cat notifications. One row per phone that said yes; a scheduled job calls
 * sendDue() every quarter of an hour and each phone gets at most one message a
 * day, at or after the hour it chose, in its own time zone.
 */
export const pushConfigured = () => !!(process.env.DATABASE_URL && process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
export const publicKey = () => process.env.VAPID_PUBLIC_KEY ?? "";

let ready: Promise<void> | null = null;
async function db() {
  const p = sqlPool();
  ready ??= p.query(`
    CREATE TABLE IF NOT EXISTS push_subs (
      endpoint   text PRIMARY KEY,
      sub        jsonb NOT NULL,
      info       jsonb NOT NULL,
      last_sent  text NOT NULL DEFAULT '',
      seq        integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now()
    )`).then(() => undefined, (e) => { ready = null; throw e; });
  await ready;
  return p;
}

let vapidSet = false;
function vapid() {
  if (vapidSet) return;
  webpush.setVapidDetails("https://pawprint.ample.run", process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  vapidSet = true;
}

export async function saveSub(sub: PushSub, info: SubInfo) {
  const p = await db();
  const n = await p.query("SELECT count(*)::int AS n FROM push_subs");
  if (n.rows[0].n >= 500) await p.query("DELETE FROM push_subs WHERE endpoint IN (SELECT endpoint FROM push_subs ORDER BY created_at LIMIT 50)");
  // A random starting point, so two phones with the same cat don't get the same line on the same day.
  await p.query(
    `INSERT INTO push_subs (endpoint, sub, info, seq) VALUES ($1, $2, $3, floor(random() * 1000)::int)
     ON CONFLICT (endpoint) DO UPDATE SET sub = EXCLUDED.sub, info = EXCLUDED.info`,
    [sub.endpoint, JSON.stringify(sub), JSON.stringify(info)],
  );
}

export async function updateInfo(endpoint: string, info: SubInfo): Promise<boolean> {
  const p = await db();
  const r = await p.query("UPDATE push_subs SET info = $2 WHERE endpoint = $1", [endpoint, JSON.stringify(info)]);
  return (r.rowCount ?? 0) > 0;
}

export async function removeSub(endpoint: string) {
  const p = await db();
  await p.query("DELETE FROM push_subs WHERE endpoint = $1", [endpoint]);
}

async function deliver(sub: PushSub, title: string, body: string): Promise<"ok" | "gone" | "failed"> {
  vapid();
  try {
    await webpush.sendNotification(sub, JSON.stringify({ title, body, url: "/" }), { TTL: 6 * 3600, urgency: "normal" });
    return "ok";
  } catch (e) {
    const code = (e as { statusCode?: number }).statusCode;
    return code === 404 || code === 410 ? "gone" : "failed";
  }
}

/** Send one message right now (the "try it" button). */
export async function sendTest(endpoint: string): Promise<"ok" | "gone" | "failed" | "unknown"> {
  const p = await db();
  const r = await p.query("SELECT sub, info, seq FROM push_subs WHERE endpoint = $1", [endpoint]);
  if (!r.rows[0]) return "unknown";
  const { sub, info, seq } = r.rows[0] as { sub: PushSub; info: SubInfo; seq: number };
  const note = dueNote({ ...info, hour: 0, lastOpen: "", streak: 0 }, "", seq)!;
  const res = await deliver(sub, note.title, note.body);
  if (res === "gone") await removeSub(endpoint);
  else await p.query("UPDATE push_subs SET seq = seq + 1 WHERE endpoint = $1", [endpoint]);
  return res;
}

/** Called by the scheduled job. */
export async function sendDue(now = new Date()) {
  const p = await db();
  const r = await p.query("SELECT endpoint, sub, info, last_sent, seq FROM push_subs");
  let sent = 0, gone = 0, failed = 0;
  for (const row of r.rows as { endpoint: string; sub: PushSub; info: SubInfo; last_sent: string; seq: number }[]) {
    const note = dueNote(row.info, row.last_sent, row.seq, now);
    if (!note) continue;
    const res = await deliver(row.sub, note.title, note.body);
    if (res === "gone") { gone++; await removeSub(row.endpoint); continue; }
    if (res === "failed") { failed++; continue; }
    sent++;
    await p.query("UPDATE push_subs SET last_sent = $2, seq = seq + 1 WHERE endpoint = $1", [row.endpoint, note.date]);
  }
  return { checked: r.rows.length, sent, gone, failed };
}
