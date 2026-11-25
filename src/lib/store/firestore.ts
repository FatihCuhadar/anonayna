import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue, type Firestore } from "firebase-admin/firestore";
import type { ComplaintDoc, EventDoc, ReportDoc, ResponseDoc, TestDoc } from "../types";
import { DuplicateResponseError, type Store } from "./types";

/**
 * Firestore deposu (firebase-admin). Yalnızca FIRESTORE_EMULATOR_HOST tanımlıyken seçilir;
 * bu MVP'de gerçek projeye bağlanılmaz (deploy / Blaze yok).
 * Not: Bu kutuda Java olmadığı için emulator çalıştırılamadı; bu adaptör derleniyor ama
 * emulator'a karşı uçtan uca test edilmedi (README > Bilinen eksikler).
 *
 * Koleksiyonlar: tests/{slug}, tests/{slug}/responses/{id}, tests/{slug}/responders/{deviceHash},
 * rate_limits/{key}, reports, complaints_5651, events. TTL alanı: expiresAt.
 */
export class FirestoreStore implements Store {
  readonly kind = "firestore" as const;
  private db: Firestore;

  constructor() {
    const app = getApps()[0] ?? initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID || "demo-anonayna" });
    this.db = getFirestore(app);
  }

  private test(slug: string) {
    return this.db.collection("tests").doc(slug);
  }

  async createTest(doc: TestDoc) {
    await this.test(doc.slug).create(doc);
  }

  async getTest(slug: string) {
    const snap = await this.test(slug).get();
    if (!snap.exists) return null;
    const t = snap.data() as TestDoc;
    if (t.expiresAt <= Date.now()) return null;
    return t;
  }

  async updateTest(slug: string, patch: Partial<TestDoc>) {
    await this.test(slug).update(patch);
  }

  async deleteTest(slug: string) {
    await this.db.recursiveDelete(this.test(slug));
  }

  async addResponse(doc: ResponseDoc) {
    const ref = this.test(doc.slug);
    await this.db.runTransaction(async (tx) => {
      const responder = ref.collection("responders").doc(doc.deviceHash);
      const [t, seen] = await Promise.all([tx.get(ref), tx.get(responder)]);
      if (!t.exists) throw new Error("test yok");
      if (seen.exists) throw new DuplicateResponseError();
      tx.create(responder, { createdAt: doc.createdAt, expiresAt: doc.expiresAt });
      tx.create(ref.collection("responses").doc(doc.id), doc);
      tx.update(ref, { responseCount: FieldValue.increment(1) });
    });
  }

  async listResponses(slug: string) {
    const snap = await this.test(slug).collection("responses").get();
    return snap.docs.map((d) => d.data() as ResponseDoc);
  }

  async getResponse(slug: string, id: string) {
    const snap = await this.test(slug).collection("responses").doc(id).get();
    return snap.exists ? (snap.data() as ResponseDoc) : null;
  }

  async updateResponse(slug: string, id: string, patch: Partial<ResponseDoc>) {
    await this.test(slug).collection("responses").doc(id).update(patch);
  }

  async hit(key: string, windowMs: number, now: number) {
    const ref = this.db.collection("rate_limits").doc(key);
    return this.db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const d = snap.data() as { count: number; windowStart: number } | undefined;
      if (!d || now - d.windowStart >= windowMs) {
        tx.set(ref, { count: 1, windowStart: now, expiresAt: now + windowMs });
        return 1;
      }
      tx.update(ref, { count: d.count + 1 });
      return d.count + 1;
    });
  }

  async addReport(doc: ReportDoc) {
    await this.db.collection("reports").doc(doc.id).set(doc);
  }

  async addComplaint(doc: ComplaintDoc) {
    await this.db.collection("complaints_5651").doc(doc.id).set(doc);
  }

  async addEvent(doc: EventDoc) {
    await this.db.collection("events").doc(doc.id).set(doc);
  }

  async listEvents() {
    const snap = await this.db.collection("events").get();
    return snap.docs.map((d) => d.data() as EventDoc);
  }

  /** Üretimde Firestore TTL politikası (expiresAt) kullanılmalı; bu yalnızca emulator/elle temizlik içindir. */
  async purgeExpired(now: number) {
    let n = 0;
    const expired = await this.db.collection("tests").where("expiresAt", "<=", now).get();
    for (const d of expired.docs) {
      await this.db.recursiveDelete(d.ref);
      n++;
    }
    for (const col of ["reports", "complaints_5651", "events", "rate_limits"]) {
      const snap = await this.db.collection(col).where("expiresAt", "<=", now).get();
      for (const d of snap.docs) {
        await d.ref.delete();
        n++;
      }
    }
    return n;
  }
}
