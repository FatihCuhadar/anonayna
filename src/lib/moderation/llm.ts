/**
 * Takılabilir LLM moderasyon kancası — VARSAYILAN KAPALI.
 *
 * Sağlayıcı: Groq (OpenAI uyumlu API). Gemini varsayılan değildir.
 * Ortam:
 *   LLM_MODERATION_ENABLED=true
 *   GROQ_API_KEY=...          (yoksa gerçek çağrı yapılmaz; kural filtresi yine çalışır)
 *   GROQ_MODEL=openai/gpt-oss-safeguard-20b   (alternatif: openai/gpt-oss-20b)
 *
 * Etkin, anahtar var ve istek 429/hata verirse not REDDEDİLİR (fail-closed).
 * Kural filtresi LLM kapalıyken, anahtar yokken ve 429'da da her zaman çalışır.
 */
export type LlmVerdict = "allow" | "reject";

export interface LlmModerator {
  name: string;
  classify(text: string): Promise<{ verdict: LlmVerdict; category?: string }>;
}

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-safeguard-20b";
export const ALTERNATIVE_GROQ_MODEL = "openai/gpt-oss-20b";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

let override: LlmModerator | null | undefined;

/** Testler için sağlayıcıyı değiştirir. undefined → ortam değişkenlerine dön. */
export function setLlmModeratorForTests(m: LlmModerator | null | undefined) {
  override = m;
}

export function createGroqModerator(apiKey: string, model: string, fetchImpl: typeof fetch = fetch): LlmModerator {
  return {
    name: "groq",
    async classify(text: string) {
      const res = await fetchImpl(GROQ_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: 0,
          max_tokens: 40,
          messages: [
            {
              role: "system",
              content:
                'You are a Turkish content-safety classifier for short anonymous notes. Reply with ONLY JSON: {"verdict":"allow"} or {"verdict":"reject","category":"abuse|dox|contact|other"}. Reject threats, doxxing, slurs, sexual harassment, and contact information. Allow mild teasing (e.g. salak/aptal) without slurs or private data. Do not repeat the user text.',
            },
            { role: "user", content: text.slice(0, 500) },
          ],
        }),
      });
      if (res.status === 429) throw new Error("llm_429");
      if (!res.ok) throw new Error(`llm_http_${res.status}`);
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const content = data.choices?.[0]?.message?.content ?? "";
      const jsonStart = content.indexOf("{");
      const jsonEnd = content.lastIndexOf("}");
      const parsed = JSON.parse(jsonStart >= 0 ? content.slice(jsonStart, jsonEnd + 1) : content) as {
        verdict?: string;
      };
      if (parsed.verdict === "allow") return { verdict: "allow" };
      if (parsed.verdict === "reject") return { verdict: "reject" };
      throw new Error("llm_bad_verdict");
    },
  };
}

export function getLlmModerator(): LlmModerator | null {
  if (override !== undefined) return override;
  if (process.env.LLM_MODERATION_ENABLED !== "true") return null;
  const key = process.env.GROQ_API_KEY;
  if (!key) return null; // anahtar yoksa gerçek çağrı yapılmaz
  return createGroqModerator(key, process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL);
}
