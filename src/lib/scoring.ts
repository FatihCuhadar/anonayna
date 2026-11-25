import { QUESTION_COUNT } from "./config";
import type { ArchetypeKey, Theme } from "./types";

export const ARCHETYPE_KEYS: ArchetypeKey[] = ["a", "b", "c", "d"];

export function isValidAnswers(theme: Theme, answers: unknown): answers is number[] {
  return (
    Array.isArray(answers) &&
    answers.length === QUESTION_COUNT &&
    theme.questions.length === QUESTION_COUNT &&
    answers.every(
      (a, i) => Number.isInteger(a) && a >= 0 && a < theme.questions[i].choices.length,
    )
  );
}

/** Cevaplardan baskın arketipi hesaplar. Eşitlikte son verilen cevabın arketipi kazanır (deterministik). */
export function computeArchetype(theme: Theme, answers: number[]): ArchetypeKey {
  if (!isValidAnswers(theme, answers)) throw new Error("Geçersiz cevaplar");
  const tally: Record<ArchetypeKey, number> = { a: 0, b: 0, c: 0, d: 0 };
  answers.forEach((choiceIdx, qi) => {
    tally[theme.questions[qi].choices[choiceIdx].archetype] += 1;
  });
  const max = Math.max(...Object.values(tally));
  const tied = ARCHETYPE_KEYS.filter((k) => tally[k] === max);
  if (tied.length === 1) return tied[0];
  for (let qi = answers.length - 1; qi >= 0; qi--) {
    const k = theme.questions[qi].choices[answers[qi]].archetype;
    if (tied.includes(k)) return k;
  }
  return tied[0];
}

export function isValidRating(n: unknown): n is number {
  return Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 5;
}

export function isValidRatings(r: unknown): r is [number, number, number] {
  return Array.isArray(r) && r.length === 3 && r.every(isValidRating);
}
