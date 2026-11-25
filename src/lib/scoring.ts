import { CLAIM_COUNT, QUESTION_COUNT } from "./config";
import { UYUM4_VALUES } from "./themes";
import type { Ratings, Theme } from "./types";

export function isValidAnswers(theme: Theme, answers: unknown): answers is number[] {
  return (
    Array.isArray(answers) &&
    answers.length === QUESTION_COUNT &&
    theme.questions.length === QUESTION_COUNT &&
    answers.every((a, i) => Number.isInteger(a) && a >= 0 && a < theme.questions[i].choices.length)
  );
}

/** Şık puanları toplanır; en yüksek arketip kazanır. Eşitlikte archetypes dizisinde önce gelen. */
export function computeArchetype(theme: Theme, answers: number[]): string {
  if (!isValidAnswers(theme, answers)) throw new Error("Geçersiz cevaplar");
  const totals = new Map<string, number>(theme.archetypes.map((a) => [a.id, 0]));
  for (let qi = 0; qi < answers.length; qi++) {
    const scores = theme.questions[qi].choices[answers[qi]].scores;
    for (const [id, n] of Object.entries(scores)) {
      totals.set(id, (totals.get(id) ?? 0) + n);
    }
  }
  let best = theme.archetypes[0].id;
  let bestScore = totals.get(best) ?? 0;
  for (const a of theme.archetypes) {
    const s = totals.get(a.id) ?? 0;
    if (s > bestScore) {
      best = a.id;
      bestScore = s;
    }
  }
  return best;
}

export function tallyScores(theme: Theme, answers: number[]): Record<string, number> {
  if (!isValidAnswers(theme, answers)) throw new Error("Geçersiz cevaplar");
  const totals: Record<string, number> = Object.fromEntries(theme.archetypes.map((a) => [a.id, 0]));
  for (let qi = 0; qi < answers.length; qi++) {
    for (const [id, n] of Object.entries(theme.questions[qi].choices[answers[qi]].scores)) {
      totals[id] = (totals[id] ?? 0) + n;
    }
  }
  return totals;
}

export function isValidRating(n: unknown): n is number {
  return typeof n === "number" && Number.isInteger(n) && UYUM4_VALUES.includes(n);
}

export function isValidRatings(r: unknown): r is Ratings {
  return Array.isArray(r) && r.length === CLAIM_COUNT && r.every(isValidRating);
}
