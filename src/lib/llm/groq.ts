/**
 * THE TIME SET — Minimal Groq chat-completions client.
 *
 * Uses plain fetch; no Groq SDK. Key lives in process.env.GROQ_API_KEY
 * (server-only — never imported from client components).
 *
 * Retry policy: one retry on 429 or 5xx with exponential backoff + jitter.
 */

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_TIMEOUT_MS = 60_000;

export interface GroqMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface GroqRequestBody {
  model: string;
  messages: GroqMessage[];
  temperature: number;
  max_tokens?: number;
}

interface GroqResponseBody {
  choices: Array<{
    message: {
      content: string | null;
    };
  }>;
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function jitter(max = 1500): number {
  return Math.random() * max;
}

function getApiKey(): string {
  const key = process.env.GROQ_API_KEY;
  if (!key || key === "gsk_replace_me") {
    throw new Error(
      "GROQ_API_KEY is not set. Add it to .env.local (never commit that file).",
    );
  }
  return key;
}

function getModel(): string {
  return process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";
}

/**
 * Send a chat-completion request to Groq and return the assistant message text.
 *
 * @param messages   - Ordered list of chat messages (system + user at minimum).
 * @param temperature - Sampling temperature (default 0.3 — low variance for grounded output).
 * @param maxTokens  - Optional token cap.
 */
export async function groqChat(
  messages: GroqMessage[],
  temperature = 0.3,
  maxTokens?: number,
): Promise<string> {
  const apiKey = getApiKey();
  const model = getModel();

  const body: GroqRequestBody = {
    model,
    messages,
    temperature,
    ...(maxTokens !== undefined && { max_tokens: maxTokens }),
  };

  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt > 0) {
      // Backoff before retry: 4 s base + jitter
      await sleep(4000 + jitter());
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), GROQ_TIMEOUT_MS);

    try {
      const response = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Retry on rate-limit or server errors
      if (response.status === 429 || response.status >= 500) {
        if (attempt === 0) continue;
        const text = await response.text().catch(() => "(no body)");
        throw new Error(`Groq API error ${response.status}: ${text.slice(0, 200)}`);
      }

      if (!response.ok) {
        const text = await response.text().catch(() => "(no body)");
        throw new Error(`Groq API error ${response.status}: ${text.slice(0, 200)}`);
      }

      const data = (await response.json()) as GroqResponseBody;
      const content = data.choices?.[0]?.message?.content;
      if (content == null) {
        throw new Error("Groq returned an empty message content.");
      }
      return content;
    } catch (err) {
      clearTimeout(timeoutId);
      if (attempt === 0 && err instanceof Error && err.name !== "AbortError") {
        // Network or parse error — retry once
        continue;
      }
      throw err;
    }
  }

  // Should be unreachable, but TypeScript needs a return path.
  throw new Error("groqChat: exceeded retry attempts.");
}
