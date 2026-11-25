import type { ComplaintDoc, EventDoc, ReportDoc, ResponseDoc, TestDoc } from "../types";

export class DuplicateResponseError extends Error {
  constructor() {
    super("Bu cihazdan bu teste zaten yanıt verildi.");
  }
}

export interface Store {
  readonly kind: "memory" | "firestore";
  createTest(doc: TestDoc): Promise<void>;
  getTest(slug: string): Promise<TestDoc | null>;
  updateTest(slug: string, patch: Partial<TestDoc>): Promise<void>;
  /** Testi ve tüm yanıtlarını siler (KVKK silme hakkı / 30 gün). */
  deleteTest(slug: string): Promise<void>;
  /** Atomik: aynı cihaz ikinci kez yanıt veremez (DuplicateResponseError), sayaç artar. */
  addResponse(doc: ResponseDoc): Promise<void>;
  listResponses(slug: string): Promise<ResponseDoc[]>;
  getResponse(slug: string, id: string): Promise<ResponseDoc | null>;
  updateResponse(slug: string, id: string, patch: Partial<ResponseDoc>): Promise<void>;
  /** Sabit pencereli sayaç; pencere içindeki güncel sayıyı döndürür. */
  hit(key: string, windowMs: number, now: number): Promise<number>;
  addReport(doc: ReportDoc): Promise<void>;
  addComplaint(doc: ComplaintDoc): Promise<void>;
  addEvent(doc: EventDoc): Promise<void>;
  listEvents(): Promise<EventDoc[]>;
  /** Süresi dolan kayıtları siler; silinen kayıt sayısını döndürür. */
  purgeExpired(now: number): Promise<number>;
}
