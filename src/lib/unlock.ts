import { UNLOCK_MIN_RESPONSES } from "./config";
import { claimTexts, getArchetype } from "./themes";
import type { ResponseDoc, TestDoc, Theme } from "./types";

export function isUnlocked(responseCount: number): boolean {
  return responseCount >= UNLOCK_MIN_RESPONSES;
}

export interface BlindSpotRow {
  claim: string;
  self: number;
  friends: number;
  /** friends - self; pozitif: çevre bu iddiayı daha doğru buluyor. */
  gap: number;
}

export interface OwnerNote {
  id: string;
  text: string;
}

export interface ComparisonSummary {
  selfArchetype: string;
  friendsArchetype: string;
  friendsArchetypeVotes: number;
  sameArchetype: boolean;
  biggestGap: BlindSpotRow | null;
  headline: string;
}

export type OwnerView =
  | {
      locked: true;
      responseCount: number;
      needed: number;
      notePreview: string | null;
      approvedNoteCount: number;
    }
  | {
      locked: false;
      responseCount: number;
      blindSpot: BlindSpotRow[];
      archetypeVotes: { id: string; name: string; votes: number }[];
      notes: OwnerNote[];
      comparison: ComparisonSummary;
    };

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Not sırası kim yazdı tahminine yol açmasın diye karıştırılır. */
export function shuffle<T>(arr: T[], rand: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Önizleme: ilk onaylı notun yalnızca başı görünür. */
export function previewOf(note: string): string {
  const words = note.trim().split(/\s+/);
  const head = words.slice(0, 2).join(" ");
  return words.length > 2 || head.length < note.trim().length ? `${head.slice(0, 18)}…` : head.slice(0, 18);
}

export function computeBlindSpot(test: TestDoc, theme: Theme, responses: ResponseDoc[]): BlindSpotRow[] {
  const claims = claimTexts(theme);
  return claims.map((claim, i) => {
    const friends = responses.length ? responses.reduce((s, r) => s + r.ratings[i], 0) / responses.length : 0;
    return { claim, self: test.selfRatings[i], friends: round1(friends), gap: round1(friends - test.selfRatings[i]) };
  });
}

export function computeArchetypeVotes(theme: Theme, responses: ResponseDoc[]) {
  return theme.archetypes.map((a) => ({
    id: a.id,
    name: a.name,
    votes: responses.filter((r) => r.archetypeGuess === a.id).length,
  }));
}

export function computeComparison(test: TestDoc, theme: Theme, responses: ResponseDoc[]): ComparisonSummary {
  const self = getArchetype(theme, test.archetypeId);
  const votes = computeArchetypeVotes(theme, responses);
  const maxVotes = Math.max(0, ...votes.map((v) => v.votes));
  const top = votes.filter((v) => v.votes === maxVotes);
  // Eşitlikte sahibinkinden farklı olan arketip tercih edilir (daha açıklayıcı sonuç).
  const pick = top.find((v) => v.id !== test.archetypeId) ?? top[0];
  const blind = computeBlindSpot(test, theme, responses);
  const biggestGap = blind.length
    ? blind.reduce((best, row) => (Math.abs(row.gap) > Math.abs(best.gap) ? row : best), blind[0])
    : null;
  const same = pick.id === test.archetypeId;
  return {
    selfArchetype: self.name,
    friendsArchetype: pick.name,
    friendsArchetypeVotes: pick.votes,
    sameArchetype: same,
    biggestGap,
    headline: same
      ? `Ben kendimi ${self.name} sandım, arkadaşlarım da aynısını dedi.`
      : `Ben kendimi ${self.name} sandım, arkadaşlarım ${pick.name} dedi.`,
  };
}

export function buildOwnerView(test: TestDoc, theme: Theme, responses: ResponseDoc[]): OwnerView {
  const visibleNotes = responses.filter((r) => r.noteStatus === "approved" && r.note);
  if (!isUnlocked(responses.length)) {
    return {
      locked: true,
      responseCount: responses.length,
      needed: UNLOCK_MIN_RESPONSES - responses.length,
      notePreview: visibleNotes[0]?.note ? previewOf(visibleNotes[0].note) : null,
      approvedNoteCount: visibleNotes.length,
    };
  }
  return {
    locked: false,
    responseCount: responses.length,
    blindSpot: computeBlindSpot(test, theme, responses),
    archetypeVotes: computeArchetypeVotes(theme, responses),
    notes: shuffle(visibleNotes).map((r) => ({ id: r.id, text: r.note as string })),
    comparison: computeComparison(test, theme, responses),
  };
}
