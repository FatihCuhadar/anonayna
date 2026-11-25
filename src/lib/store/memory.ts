import type { ComplaintDoc, EventDoc, ReportDoc, ResponseDoc, TestDoc } from "../types";
import { DuplicateResponseError, type Store } from "./types";

/**
 * Bellek-içi depo. Firestore emulator (Java gerektirir) yokken akışı çalıştırmak için.
 * Sunucu yeniden başlayınca veriler kaybolur. Üretimde kullanılmaz.
 */
export class MemoryStore implements Store {
  readonly kind = "memory" as const;
  tests = new Map<string, TestDoc>();
  responses = new Map<string, Map<string, ResponseDoc>>();
  responders = new Map<string, Set<string>>();
  counters = new Map<string, { count: number; windowStart: number; windowMs: number }>();
  reports: ReportDoc[] = [];
  complaints: ComplaintDoc[] = [];
  events: EventDoc[] = [];

  private live(slug: string, now = Date.now()): TestDoc | null {
    const t = this.tests.get(slug);
    if (!t) return null;
    if (t.expiresAt <= now) {
      this.dropTest(slug);
      return null;
    }
    return t;
  }

  private dropTest(slug: string) {
    this.tests.delete(slug);
    this.responses.delete(slug);
    this.responders.delete(slug);
  }

  async createTest(doc: TestDoc) {
    if (this.tests.has(doc.slug)) throw new Error("slug çakışması");
    this.tests.set(doc.slug, { ...doc });
    this.responses.set(doc.slug, new Map());
    this.responders.set(doc.slug, new Set());
  }

  async getTest(slug: string) {
    const t = this.live(slug);
    return t ? { ...t } : null;
  }

  async updateTest(slug: string, patch: Partial<TestDoc>) {
    const t = this.live(slug);
    if (!t) throw new Error("test yok");
    this.tests.set(slug, { ...t, ...patch, slug });
  }

  async deleteTest(slug: string) {
    this.dropTest(slug);
  }

  async addResponse(doc: ResponseDoc) {
    const t = this.live(doc.slug);
    if (!t) throw new Error("test yok");
    const seen = this.responders.get(doc.slug)!;
    if (seen.has(doc.deviceHash)) throw new DuplicateResponseError();
    seen.add(doc.deviceHash);
    this.responses.get(doc.slug)!.set(doc.id, { ...doc });
    t.responseCount += 1;
  }

  async listResponses(slug: string) {
    if (!this.live(slug)) return [];
    return [...(this.responses.get(slug)?.values() ?? [])].map((r) => ({ ...r }));
  }

  async getResponse(slug: string, id: string) {
    if (!this.live(slug)) return null;
    const r = this.responses.get(slug)?.get(id);
    return r ? { ...r } : null;
  }

  async updateResponse(slug: string, id: string, patch: Partial<ResponseDoc>) {
    const r = this.responses.get(slug)?.get(id);
    if (!r) throw new Error("yanıt yok");
    this.responses.get(slug)!.set(id, { ...r, ...patch, id, slug });
  }

  async hit(key: string, windowMs: number, now: number) {
    const c = this.counters.get(key);
    if (!c || now - c.windowStart >= c.windowMs) {
      this.counters.set(key, { count: 1, windowStart: now, windowMs });
      return 1;
    }
    c.count += 1;
    return c.count;
  }

  async addReport(doc: ReportDoc) {
    this.reports.push({ ...doc });
  }

  async addComplaint(doc: ComplaintDoc) {
    this.complaints.push({ ...doc });
  }

  async addEvent(doc: EventDoc) {
    this.events.push({ ...doc });
  }

  async listEvents() {
    return [...this.events];
  }

  async purgeExpired(now: number) {
    let n = 0;
    for (const [slug, t] of this.tests) {
      if (t.expiresAt <= now) {
        n += 1 + (this.responses.get(slug)?.size ?? 0);
        this.dropTest(slug);
      }
    }
    for (const key of ["reports", "complaints", "events"] as const) {
      const before = this[key].length;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (this as any)[key] = this[key].filter((d) => d.expiresAt > now);
      n += before - this[key].length;
    }
    for (const [k, c] of this.counters) if (now - c.windowStart >= c.windowMs) this.counters.delete(k);
    return n;
  }
}
