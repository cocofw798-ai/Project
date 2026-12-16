import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { Pool } from "pg";
import { capStats, nameKey, type Row, type Stats } from "./logic";

/**
 * The leaderboard's storage: one Postgres table, created on first use.
 * Needs DATABASE_URL; without it the leaderboard reports that it isn't set up.
 * A player proves who they are with a random token kept on their phone; only its hash is stored.
 */
let pool: Pool | null = null;
let ready: Promise<void> | null = null;

export const boardConfigured = () => !!process.env.DATABASE_URL;

/** The shared connection pool (the cat notifications keep their table here too). */
export const sqlPool = () => getPool();

function getPool(): Pool {
  if (pool) return pool;
  const url = new URL(process.env.DATABASE_URL!);
  const mode = url.searchParams.get("sslmode");
  url.searchParams.delete("sslmode");
  // Managed databases ask for TLS; their certificates aren't in Node's default store.
  const ssl = mode && mode !== "disable" ? { rejectUnauthorized: false } : undefined;
  pool = new Pool({ connectionString: url.toString(), ssl, max: 4, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 8_000 });
  pool.on("error", () => { /* a dropped idle connection; the next query opens a new one */ });
  return pool;
}

async function db() {
  const p = getPool();
  ready ??= p.query(`
    CREATE TABLE IF NOT EXISTS board_players (
      id          text PRIMARY KEY,
      name        text NOT NULL,
      name_key    text NOT NULL UNIQUE,
      token_hash  text NOT NULL UNIQUE,
      cat         text NOT NULL DEFAULT 'orange',
      lessons     integer NOT NULL DEFAULT 0,
      seconds     bigint NOT NULL DEFAULT 0,
      recent      jsonb NOT NULL DEFAULT '{"days":{},"lessons":{}}',
      created_at  timestamptz NOT NULL DEFAULT now(),
      updated_at  timestamptz NOT NULL DEFAULT now()
    )`).then(() => undefined, (e) => { ready = null; throw e; });
  await ready;
  return p;
}

const hash = (token: string) => createHash("sha256").update(token).digest("hex");
const fromDb = (r: Record<string, unknown>): Row => ({
  id: r.id as string, name: r.name as string, cat: r.cat as string, lessons: Number(r.lessons), seconds: Number(r.seconds),
  recent: (r.recent as Row["recent"]) ?? { days: {}, lessons: {} }, updated_at: new Date(r.updated_at as string),
});

/** Join with a new name. Null if the name is taken. */
export async function joinPlayer(name: string, cat: string, stats: Stats): Promise<{ id: string; token: string } | null> {
  const p = await db();
  const id = randomBytes(9).toString("base64url");
  const token = randomBytes(24).toString("base64url");
  try {
    await p.query(
      "INSERT INTO board_players (id, name, name_key, token_hash, cat, lessons, seconds, recent) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
      [id, name, nameKey(name), hash(token), cat, stats.lessons, stats.seconds, JSON.stringify(stats.recent)],
    );
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return null; // unique: name taken
    throw e;
  }
  return { id, token };
}

async function byToken(token: string): Promise<Row | null> {
  const p = await db();
  const r = await p.query("SELECT * FROM board_players WHERE token_hash = $1", [hash(token)]);
  return r.rows[0] ? fromDb(r.rows[0]) : null;
}

/** Update a player's totals. Null if the token is unknown (they left, or it was never valid). */
export async function syncPlayer(token: string, cat: string, stats: Stats): Promise<Row | null> {
  const prev = await byToken(token);
  if (!prev) return null;
  const next = capStats(prev, stats);
  const p = await db();
  const r = await p.query(
    "UPDATE board_players SET cat=$2, lessons=$3, seconds=$4, recent=$5, updated_at=now() WHERE id=$1 RETURNING *",
    [prev.id, cat, next.lessons, next.seconds, JSON.stringify(next.recent)],
  );
  return r.rows[0] ? fromDb(r.rows[0]) : null;
}

/** Change name. "taken", "unknown" or the row. */
export async function renamePlayer(token: string, name: string): Promise<Row | "taken" | "unknown"> {
  const prev = await byToken(token);
  if (!prev) return "unknown";
  const p = await db();
  try {
    const r = await p.query("UPDATE board_players SET name=$2, name_key=$3 WHERE id=$1 RETURNING *", [prev.id, name, nameKey(name)]);
    return fromDb(r.rows[0]);
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return "taken";
    throw e;
  }
}

/** Leave: the row is deleted. */
export async function removePlayer(token: string): Promise<boolean> {
  const p = await db();
  const r = await p.query("DELETE FROM board_players WHERE token_hash = $1", [hash(token)]);
  return (r.rowCount ?? 0) > 0;
}

/** Everyone on the board (most studied first), capped. */
export async function listPlayers(limit = 500): Promise<Row[]> {
  const p = await db();
  const r = await p.query("SELECT * FROM board_players ORDER BY seconds DESC LIMIT $1", [limit]);
  return r.rows.map(fromDb);
}
