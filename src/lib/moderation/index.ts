import { getLlmModerator } from "./llm";
import { messageFor, moderateByRules, type ModerationResult } from "./rules";

export type { ModerationReason, ModerationResult } from "./rules";
export { moderateByRules } from "./rules";

/** Not gösterilmeden önce: 1) kurallar 2) (etkinse) LLM. Belirsizlik ve hata → ret. */
export async function moderateNote(text: string): Promise<ModerationResult> {
  const rules = moderateByRules(text);
  if (!rules.allowed || !text.trim()) return rules;
  const llm = getLlmModerator();
  if (!llm) return rules;
  try {
    const { verdict } = await llm.classify(text.trim());
    if (verdict === "allow") return rules;
    return { allowed: false, reasons: ["llm_rejected"], message: messageFor(["llm_rejected"]) };
  } catch {
    return { allowed: false, reasons: ["llm_unavailable"], message: messageFor(["llm_unavailable"]) };
  }
}
