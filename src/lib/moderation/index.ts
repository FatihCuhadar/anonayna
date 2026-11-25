import { getLlmModerator } from "./llm";
import { userMessage, moderateByRules, type ModerationResult } from "./rules";

export type { ModerationFlag, ModerationReason, ModerationResult } from "./rules";
export { moderateByRules, userMessage } from "./rules";

/** Not gösterilmeden önce: 1) kurallar (her zaman) 2) (etkin ve anahtar varsa) LLM. */
export async function moderateNote(text: string): Promise<ModerationResult> {
  const rules = moderateByRules(text);
  if (!rules.allowed || !text.trim()) return rules;
  const llm = getLlmModerator();
  if (!llm) return rules;
  try {
    const { verdict } = await llm.classify(text.trim());
    if (verdict === "allow") return rules;
    return { allowed: false, reasons: ["llm_rejected"], flags: rules.flags, message: userMessage(["llm_rejected"]) };
  } catch {
    return { allowed: false, reasons: ["llm_unavailable"], flags: rules.flags, message: userMessage(["llm_unavailable"]) };
  }
}
