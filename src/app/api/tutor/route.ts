import { connection, type NextRequest } from "next/server";
import { ProviderError, getTutorProvider, tutorStatus } from "@/server/ai/provider";
import { buildSystemPrompt } from "@/server/ai/prompt";
import { rateLimit } from "@/server/ai/rateLimit";
import type { TutorAction, TutorRequestBody, TutorResponse, TutorTurn } from "@/server/ai/types";

const ACTIONS: TutorAction[] = ["hint", "explain", "debug", "example", "quiz", "simplify", "ask"];
const MAX_MESSAGE = 4000;
const MAX_HISTORY = 8;

export async function GET() {
  await connection();
  return Response.json(await tutorStatus(), { headers: { "Cache-Control": "no-store" } });
}

function bad(error: string, status = 400) {
  return Response.json({ ok: false, error, code: "invalid" } satisfies TutorResponse, { status });
}

export async function POST(req: NextRequest) {
  const provider = await getTutorProvider();
  if (!provider) {
    return Response.json({ ok: false, code: "not_configured", error: "The AI tutor is not configured on this server. An administrator must set ANTHROPIC_API_KEY." } satisfies TutorResponse, { status: 503 });
  }
  const len = Number(req.headers.get("content-length") || 0);
  if (len > 64_000) return bad("Request too large.", 413);

  let body: TutorRequestBody;
  try { body = await req.json(); } catch { return bad("Invalid JSON."); }
  if (!body || typeof body !== "object") return bad("Invalid request.");
  const action = ACTIONS.includes(body.action) ? body.action : "ask";
  const message = typeof body.message === "string" ? body.message.trim().slice(0, MAX_MESSAGE) : "";
  if (!message) return bad("Message is empty.");
  const ctx = body.context && typeof body.context === "object" ? body.context : {};
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : undefined);
  const context = {
    lessonId: str(ctx.lessonId, 80), exerciseId: str(ctx.exerciseId, 80), projectId: str(ctx.projectId, 80),
    code: str(ctx.code, 12_000), output: str(ctx.output, 6000), page: str(ctx.page, 200),
    experience: str(ctx.experience, 40) ?? null, field: str(ctx.field, 20) ?? null,
    hintsUsed: typeof ctx.hintsUsed === "number" ? ctx.hintsUsed : 0, attempts: typeof ctx.attempts === "number" ? ctx.attempts : 0,
  };
  const history: TutorTurn[] = (Array.isArray(body.history) ? body.history : [])
    .filter((t): t is TutorTurn => !!t && (t.role === "user" || t.role === "assistant") && typeof t.content === "string")
    .slice(-MAX_HISTORY)
    .map((t) => ({ role: t.role, content: t.content.slice(0, MAX_MESSAGE) }));
  // The API requires alternating turns starting with the user.
  while (history.length && history[0].role !== "user") history.shift();
  const messages: TutorTurn[] = [];
  for (const t of [...history, { role: "user" as const, content: message }]) {
    if (messages.length && messages[messages.length - 1].role === t.role) messages[messages.length - 1].content += "\n\n" + t.content;
    else messages.push({ ...t });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
  const rl = rateLimit(ip);
  if (!rl.ok) {
    return Response.json({ ok: false, code: "rate_limited", error: "You’ve sent a lot of tutor requests. Please wait a little.", retryAfter: rl.retryAfter } satisfies TutorResponse, { status: 429, headers: { "Retry-After": String(rl.retryAfter) } });
  }

  try {
    const r = await provider.reply({ system: buildSystemPrompt(action, context), messages, maxTokens: 1500 });
    if (r.refused || !r.text) {
      return Response.json({ ok: false, code: "refused", error: "The tutor couldn’t answer that request. Try rephrasing it around the lesson topic." } satisfies TutorResponse, { status: 200 });
    }
    return Response.json({ ok: true, reply: r.text, provider: provider.name, model: provider.model } satisfies TutorResponse);
  } catch (e) {
    const pe = e instanceof ProviderError ? e : null;
    const status = pe?.kind === "rate_limit" ? 429 : pe?.kind === "auth" ? 502 : 503;
    if (!pe) console.error("tutor: unexpected error", e);
    return Response.json({ ok: false, code: pe?.kind === "rate_limit" ? "rate_limited" : "provider_error", error: pe?.message ?? "The tutor is unavailable right now.", retryAfter: pe?.retryAfter } satisfies TutorResponse, { status });
  }
}
