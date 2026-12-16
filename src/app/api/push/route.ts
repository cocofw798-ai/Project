import { connection, type NextRequest } from "next/server";
import { publicKey, pushConfigured, removeSub, saveSub, sendTest, updateInfo } from "@/server/push/db";
import { cleanInfo, cleanSub } from "@/server/push/logic";

/**
 * Cat notifications for this phone.
 *   GET                                        -> { ok, key }   (the server's public key)
 *   POST subscribe   { sub, info }             -> { ok }
 *   POST update      { endpoint, info }        -> { ok, known }
 *   POST unsubscribe { endpoint }              -> { ok }
 *   POST test        { endpoint }              -> { ok, result }
 */
const noStore = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore });
const notSetUp = () => json({ ok: false, code: "not_configured", error: "Notifications aren't set up on this server." }, 503);

const hits = new Map<string, number[]>();
function limited(key: string, max: number, now = Date.now()) {
  const list = (hits.get(key) ?? []).filter((t) => t > now - 60_000);
  if (list.length >= max) return true;
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return false;
}

export async function GET() {
  await connection();
  if (!pushConfigured()) return notSetUp();
  return json({ ok: true, key: publicKey() });
}

export async function POST(req: NextRequest) {
  if (!pushConfigured()) return notSetUp();
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip, 20)) return json({ ok: false, error: "Too many requests. Try again in a minute." }, 429);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ ok: false, error: "Bad request." }, 400); }
  const endpoint = typeof body.endpoint === "string" ? body.endpoint.slice(0, 1000) : "";
  try {
    switch (body.action) {
      case "subscribe": {
        const sub = cleanSub(body.sub);
        if (!sub) return json({ ok: false, error: "That isn't a valid subscription." }, 400);
        await saveSub(sub, cleanInfo((body.info ?? {}) as Record<string, unknown>));
        return json({ ok: true });
      }
      case "update":
        if (!endpoint) return json({ ok: false, error: "Missing endpoint." }, 400);
        return json({ ok: true, known: await updateInfo(endpoint, cleanInfo((body.info ?? {}) as Record<string, unknown>)) });
      case "unsubscribe":
        if (endpoint) await removeSub(endpoint);
        return json({ ok: true });
      case "test":
        if (!endpoint) return json({ ok: false, error: "Missing endpoint." }, 400);
        if (limited(`test:${endpoint}`, 3)) return json({ ok: false, error: "Give the cat a minute to think of something new." }, 429);
        return json({ ok: true, result: await sendTest(endpoint) });
      default:
        return json({ ok: false, error: "Unknown action." }, 400);
    }
  } catch {
    return json({ ok: false, code: "unavailable", error: "Couldn't reach the cat post office. Try again in a moment." }, 503);
  }
}
