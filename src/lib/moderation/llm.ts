/**
 * Takılabilir LLM moderasyon kancası — VARSAYILAN KAPALI.
 *
 * Kural filtresinden geçen notlar, LLM_MODERATION_ENABLED=true ise burada ikinci kez denetlenir.
 * Hiçbir ücretli sağlayıcı bağlı değil. Gerçek bir sağlayıcı (ör. Gemini Flash ücretsiz katman)
 * Fatih'in onayından sonra `createProvider` içine eklenecek.
 * Etkinleştirilip sağlayıcı hata verirse veya tanımsızsa not REDDEDİLİR (fail-closed).
 */
export type LlmVerdict = "allow" | "reject";

export interface LlmModerator {
  name: string;
  classify(text: string): Promise<{ verdict: LlmVerdict; category?: string }>;
}

let override: LlmModerator | null | undefined;

/** Testler için sağlayıcıyı değiştirir. undefined → ortam değişkenlerine dön. */
export function setLlmModeratorForTests(m: LlmModerator | null | undefined) {
  override = m;
}

function createProvider(name: string): LlmModerator {
  return {
    name,
    async classify() {
      throw new Error(`LLM moderasyon sağlayıcısı yapılandırılmadı: ${name}`);
    },
  };
}

export function getLlmModerator(): LlmModerator | null {
  if (override !== undefined) return override;
  if (process.env.LLM_MODERATION_ENABLED !== "true") return null;
  return createProvider(process.env.LLM_MODERATION_PROVIDER || "tanımsız");
}
