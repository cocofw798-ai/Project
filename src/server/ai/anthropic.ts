import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { ProviderError, type TutorProvider } from "./provider";
import type { TutorTurn } from "./types";

/** Claude via the official SDK. The key is read on the server only and never sent to the browser. */
export class AnthropicTutor implements TutorProvider {
  readonly name = "Anthropic";
  private client: Anthropic;
  constructor(apiKey: string, readonly model: string) {
    this.client = new Anthropic({ apiKey, maxRetries: 2, timeout: 60_000 });
  }

  async reply({ system, messages, maxTokens }: { system: string; messages: TutorTurn[]; maxTokens: number }) {
    try {
      const res = await this.client.messages.create({
        model: this.model,
        max_tokens: maxTokens,
        system,
        messages,
        // Tutoring replies are short and conversational; low effort keeps them quick.
        output_config: { effort: "low" },
      });
      if (res.stop_reason === "refusal") return { text: "", refused: true };
      const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
      return { text, refused: false };
    } catch (e) {
      if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new ProviderError("The tutor's API key was rejected.", "auth");
      if (e instanceof Anthropic.RateLimitError) {
        const ra = Number(e.headers?.get?.("retry-after"));
        throw new ProviderError("The AI provider is rate-limiting requests.", "rate_limit", Number.isFinite(ra) ? ra : undefined);
      }
      if (e instanceof Anthropic.BadRequestError) throw new ProviderError("The AI provider rejected the request.", "bad_request");
      if (e instanceof Anthropic.APIConnectionError || e instanceof Anthropic.InternalServerError) throw new ProviderError("The AI provider is unreachable right now.", "unavailable");
      if (e instanceof Anthropic.APIError) throw new ProviderError(`The AI provider returned an error (${e.status ?? "unknown"}).`, "unknown");
      throw new ProviderError("Unexpected error contacting the AI provider.", "unknown");
    }
  }
}
