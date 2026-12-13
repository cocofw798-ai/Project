import { connection, type NextRequest } from "next/server";
import { boardConfigured, joinPlayer, listPlayers, removePlayer, renamePlayer, syncPlayer } from "@/server/board/db";
import { checkName, cleanCat, cleanStats, toPublic, weekStartToronto } from "@/server/board/logic";

/**
 * The leaderboard. GET lists everyone; POST with an action changes your own entry:
 *   join   { name, cat, stats }          -> { id, token }
 *   sync   { token, cat, stats }         -> { ok }
 *   rename { token, name }               -> { ok, name }
 *   leave  { token }                     -> { ok }
 */
const noStore = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore });
const notSetUp = () => json({ ok: false, code: "not_configured", error: "The leaderboard isn't set up on this server." }, 503);

// A small per-address limit, kept in memory: plenty for a phone syncing every few minutes.
const hits = new Map<string, number[]>();
function limited(key: string, now = Date.now()) {
  const list = (hits.get(key) ?? []).filter((t) => t > now - 60_000);
  if (list.length >= 30) return true;
  list.push(now);
  hits.set(key, list);
  if (hits.size > 5000) hits.clear();
  return false;
}

export async function GET() {
  await connection();
  if (!boardConfigured()) return notSetUp();
  try {
    const week = weekStartToronto();
    const players = (await listPlayers()).map((r) => toPublic(r, week));
    return json({ ok: true, week, players });
  } catch {
    return json({ ok: false, code: "unavailable", error: "Couldn't load the leaderboard. Try again in a moment." }, 503);
  }
}

export async function POST(req: NextRequest) {
  if (!boardConfigured()) return notSetUp();
  if (Number(req.headers.get("content-length") || 0) > 8_000) return json({ ok: false, error: "Request too large." }, 413);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  if (limited(ip)) return json({ ok: false, code: "rate_limited", error: "Too many requests. Wait a minute." }, 429);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ ok: false, error: "Invalid JSON." }, 400); }
  if (!body || typeof body !== "object") return json({ ok: false, error: "Invalid request." }, 400);
  const token = typeof body.token === "string" ? body.token.slice(0, 100) : "";

  try {
    switch (body.action) {
      case "join": {
        const n = checkName(body.name);
        if (!n.ok) return json({ ok: false, code: "bad_name", error: n.error }, 400);
        const r = await joinPlayer(n.name, cleanCat(body.cat), cleanStats(body.stats));
        if (!r) return json({ ok: false, code: "taken", error: "That name is taken. Try another." }, 409);
        return json({ ok: true, ...r, name: n.name });
      }
      case "sync": {
        const r = await syncPlayer(token, cleanCat(body.cat), cleanStats(body.stats));
        if (!r) return json({ ok: false, code: "unknown", error: "You're not on the leaderboard." }, 404);
        return json({ ok: true, name: r.name });
      }
      case "rename": {
        const n = checkName(body.name);
        if (!n.ok) return json({ ok: false, code: "bad_name", error: n.error }, 400);
        const r = await renamePlayer(token, n.name);
        if (r === "taken") return json({ ok: false, code: "taken", error: "That name is taken. Try another." }, 409);
        if (r === "unknown") return json({ ok: false, code: "unknown", error: "You're not on the leaderboard." }, 404);
        return json({ ok: true, name: r.name });
      }
      case "leave":
        await removePlayer(token);
        return json({ ok: true });
      default:
        return json({ ok: false, error: "Unknown action." }, 400);
    }
  } catch {
    return json({ ok: false, code: "unavailable", error: "The leaderboard is unavailable right now. Try again in a moment." }, 503);
  }
}
