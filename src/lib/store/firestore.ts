import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, FieldValue, type Firestore } from "firebase-admin/firestore";
import type { ComplaintDoc, EventDoc, ReportDoc, ResponseDoc, TestDoc } from "../types";
import { DuplicateResponseError, type Store } from "./types";

/**
 * Firestore deposu (firebase-admin). Vercel route handler'larından bağlanır; Firebase Functions yok.
 * Firestore TTL politikası kullanılmaz. Süresi dolan kayıtlar okurken silinir/gizlenir;
 * günlük temizlik /api/cron/purge ile normal silmedir.
 *
 * Koleksiyonlar: tests/{slug}, tests/{slug}/responses/{id}, tests/{slug}/responders/{deviceHash},
 * rate_limits/{key}, reports, complaints_5651, events. Süre alanı: expiresAt.
 */
function initFirebase(): App {
  if (getApps()[0]) return getApps()[0]!;
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    return initializeApp({ projectId: process.env.FIREBASE_PROJECT_ID || "demo-anonayna" });
  }
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const cred = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT) as {
      project_id: string;
      client_email: string;
      private_key: string;
    };
    return initializeApp({
      credential: cert({
        projectId: cred.project_id,
        clientEmail: cred.client_email,
        privateKey: cred.private_key,
      }),
      projectId: cred.project_id,
    });
  }
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!projectId || !clientEmail || !privateKey) throw new Error("Firebase servis hesabı env eksik");
  return initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), projectId });
}

export class FirestoreStore implements Store {
  readonly kind = "firestore" as const;
  private db: Firestore;

  constructor() {
    this.db = getFirestore(initFirebase());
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
    const doc = snap.data() as TestDoc;
    if (doc.expiresAt <= Date.now()) {
      await this.deleteTest(slug);
      return null;
    }
    return doc;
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
    const now = Date.now();
    const snap = await this.test(slug).collection("responses").get();
    const live: ResponseDoc[] = [];
    const expired: { ref: { delete: () => Promise<unknown> } }[] = [];
    for (const d of snap.docs) {
      const row = d.data() as ResponseDoc;
      if (row.expiresAt <= now) expired.push(d);
      else live.push(row);
    }
    // Okurken süresi dolanları gizle ve sil (N+1 yok: tek liste sorgusu).
    if (expired.length) await Promise.all(expired.map((d) => d.ref.delete()));
    return live;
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

  /** Günlük cron ve elle temizlik: süresi dolan belgeleri normal silme ile kaldırır. TTL kullanılmaz. */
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
