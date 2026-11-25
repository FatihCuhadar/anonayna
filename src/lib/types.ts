export type ArchetypeKey = "a" | "b" | "c" | "d";

export interface Choice {
  text: string;
  archetype: ArchetypeKey;
}

export interface Question {
  text: string;
  choices: Choice[];
}

export interface Archetype {
  key: ArchetypeKey;
  name: string;
  tagline: string;
  /** Sahibin paylaştığı ve arkadaşların 1-5 puanladığı 3 iddia. */
  claims: [string, string, string];
}

export interface Theme {
  id: string;
  title: string;
  description: string;
  /** true: içerik yer tutucudur, yayından önce Fatih'in metinleriyle değiştirilmeli. */
  placeholder: boolean;
  questions: Question[];
  archetypes: Archetype[];
}

export type TestStatus = "open" | "frozen";

export interface TestDoc {
  slug: string;
  themeId: string;
  answers: number[];
  archetypeKey: ArchetypeKey;
  selfRatings: [number, number, number];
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
  ratings: [number, number, number];
  archetypeGuess: ArchetypeKey;
  note: string | null;
  noteStatus: NoteStatus;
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
