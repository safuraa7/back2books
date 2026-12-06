// Pluggable LLM provider. Secrets are server-side ONLY (never exposed to the
// browser). If no provider is configured we run an offline, deterministic
// "local teacher" that only restates verified content and never invents facts.

export interface LLMMessage { role: "system" | "user" | "assistant"; content: string; }

export interface LLMProvider {
  readonly name: string;
  readonly available: boolean;
  complete(messages: LLMMessage[], opts?: { temperature?: number; maxTokens?: number }): Promise<string>;
}

export class LocalTeacherProvider implements LLMProvider {
  readonly name = "local-offline";
  readonly available = true;
  async complete(): Promise<string> {
    // The local provider does not call any external model; teacher.ts supplies
    // structured, source-grounded output. This method is a safe no-op fallback.
    return "";
  }
}

// OpenAI-compatible HTTP provider. Works with hosted LLM APIs. Server-only.
export class OpenAICompatibleProvider implements LLMProvider {
  readonly name: string;
  readonly available: boolean;
  private baseUrl: string;
  private apiKey: string;
  private model: string;

  constructor() {
    this.baseUrl = (process.env.LLM_BASE_URL || "").replace(/\/$/, "");
    this.apiKey = process.env.LLM_API_KEY || "";
    this.model = process.env.LLM_MODEL || "gpt-4o-mini";
    this.name = process.env.LLM_PROVIDER_NAME || "openai-compatible";
    this.available = Boolean(this.baseUrl && this.apiKey);
  }

  async complete(messages: LLMMessage[], opts?: { temperature?: number; maxTokens?: number }): Promise<string> {
    if (!this.available) return "";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${this.apiKey}` },
        body: JSON.stringify({
          model: this.model, messages,
          temperature: opts?.temperature ?? 0.2,
          max_tokens: opts?.maxTokens ?? 1200,
        }),
        signal: controller.signal,
      });
      if (!res.ok) return "";
      const data = await res.json();
      return data?.choices?.[0]?.message?.content ?? "";
    } catch { return ""; } finally { clearTimeout(timeout); }
  }
}

let cached: LLMProvider | null = null;
export function getProvider(): LLMProvider {
  if (cached) return cached;
  const openai = new OpenAICompatibleProvider();
  cached = openai.available ? openai : new LocalTeacherProvider();
  return cached;
}
export function isLLMAvailable(): boolean { return getProvider().available; }
