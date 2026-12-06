import "server-only";
import type { TutorStatus, TutorTurn } from "./types";

/**
 * Tutor providers are interchangeable: the route only talks to this interface.
 * Anthropic is implemented first; another provider can be added by writing a
 * class with the same shape and selecting it in `getTutorProvider`.
 */
export interface TutorProvider {
  readonly name: string;
  readonly model: string;
  reply(input: { system: string; messages: TutorTurn[]; maxTokens: number }): Promise<{ text: string; refused: boolean }>;
}

export class ProviderError extends Error {
  constructor(message: string, public kind: "auth" | "rate_limit" | "unavailable" | "bad_request" | "unknown", public retryAfter?: number) { super(message); }
}

let cached: TutorProvider | null | undefined;

export async function getTutorProvider(): Promise<TutorProvider | null> {
  if (cached !== undefined) return cached;
  if (process.env.ANTHROPIC_API_KEY) {
    const { AnthropicTutor } = await import("./anthropic");
    cached = new AnthropicTutor(process.env.ANTHROPIC_API_KEY, process.env.ANTHROPIC_MODEL || "claude-opus-5-5");
  } else cached = null;
  return cached;
}

export async function tutorStatus(): Promise<TutorStatus> {
  const p = await getTutorProvider();
  return { configured: !!p, provider: p?.name ?? null, model: p?.model ?? null };
}
