export interface Choice {
  id: string;
  text: string;
  /** Arketip kimliği → eklenecek tam sayı puan. */
  scores: Record<string, number>;
}

export interface Question {
  id: string;
  text: string;
  choices: Choice[];
}

export interface Archetype {
  id: string;
  name: string;
  emoji?: string;
  description: string;
}

export interface Claim {
  id: string;
  text: string;
  scaleId: "uyum4";
}

export interface ScaleOption {
  id: string;
  label: string;
  short: string;
  value: number;
}

export interface Theme {
  id: string;
  title: string;
  description: string;
  questions: Question[];
  archetypes: Archetype[];
  claims: Claim[];
}

export type TestStatus = "open" | "frozen";

export type Ratings = [number, number, number];

export interface TestDoc {
  slug: string;
  themeId: string;
  answers: number[];
  archetypeId: string;
  selfRatings: Ratings;
  ownerTokenHash: string;
  status: TestStatus;
  responseCount: number;
  reportCount: number;
  compareShared: boolean;
  createdAt: number;
  expiresAt: number;
}

export type NoteStatus = "none" | "approved" | "deleted" | "reported";

export interface ResponseDoc {
  id: string;
  slug: string;
  ratings: Ratings;
  archetypeGuess: string;
  note: string | null;
  noteStatus: NoteStatus;
  /** Yalnızca iç kayıt (ör. hafif hakaret); sahibine gösterilmez. */
  flags?: string[];
  /** Yalnızca rate limit / tekrar engeli için; asla sahibine gösterilmez. */
  deviceHash: string;
  ipHash: string;
  createdAt: number;
  expiresAt: number;
}

export interface ReportDoc {
  id: string;
  slug: string;
  responseId: string | null;
  source: "owner" | "visitor";
  reason: string;
  createdAt: number;
  expiresAt: number;
}

export interface ComplaintDoc {
  id: string;
  url: string;
  reason: string;
  detail: string;
  contactEmail: string;
  createdAt: number;
  expiresAt: number;
}

export type EventName = "test_start" | "test_complete" | "link_copy" | "friend_open" | "friend_response";

export interface EventDoc {
  id: string;
  name: EventName;
  themeId: string | null;
  slug: string | null;
  createdAt: number;
  expiresAt: number;
}
