import {
  AUTO_FREEZE_REPORTS,
  COMPLAINT_RETENTION_MS,
  NOTE_MAX_LENGTH,
  RATE_LIMITS,
  REJECT_NOTE_MESSAGE,
  RETENTION_MS,
} from "./config";
import { moderateNote } from "./moderation";
import { computeArchetype, isValidAnswers, isValidRatings } from "./scoring";
import { hashIdentifier, hashToken, newId, newOwnerToken, newSlug, SLUG_RE, verifyToken } from "./security";
import { DuplicateResponseError, getStore, type Store } from "./store";
import { claimTexts, getArchetype, getTheme } from "./themes";
import { buildOwnerView, computeComparison, isUnlocked, type OwnerView } from "./unlock";
import type { EventName, TestDoc, Theme } from "./types";

export type Fail = { ok: false; status: number; code: string; message: string };
export type Ok<T> = { ok: true; data: T };
export type Result<T> = Ok<T> | Fail;

const fail = (status: number, code: string, message: string): Fail => ({ ok: false, status, code, message });
const ok = <T>(data: T): Ok<T> => ({ ok: true, data });

export interface Requester {
  ip: string;
  deviceId: string;
  now?: number;
}

async function limited(key: string, rule: { limit: number; windowMs: number }, now: number) {
  const store = await getStore();
  const n = await store.hit(key, rule.windowMs, now);
  return n > rule.limit;
}

const RATE_MSG = "Çok fazla deneme yaptın. Biraz sonra tekrar dene.";
const RATINGS_MSG = "Üç iddiaya da bir seçenek işaretle.";

export interface PublicTest {
  slug: string;
  themeId: string;
  themeTitle: string;
  archetypeId: string;
  archetypeName: string;
  tagline: string;
  claims: [string, string, string];
  options: { id: string; name: string; emoji?: string }[];
  frozen: boolean;
  compareShared: boolean;
  comparisonHeadline: string | null;
}

export function toPublicTest(test: TestDoc, theme: Theme, comparisonHeadline: string | null = null): PublicTest {
  const archetype = getArchetype(theme, test.archetypeId);
  return {
    slug: test.slug,
    themeId: theme.id,
    themeTitle: theme.title,
    archetypeId: archetype.id,
    archetypeName: archetype.name,
    tagline: archetype.description,
    claims: claimTexts(theme),
    options: theme.archetypes.map((a) => ({ id: a.id, name: a.name, emoji: a.emoji })),
    frozen: test.status === "frozen",
    compareShared: test.compareShared,
    comparisonHeadline,
  };
}

export async function createTest(
  input: { themeId?: unknown; answers?: unknown; selfRatings?: unknown; ageConfirmed?: unknown },
  req: Requester,
): Promise<Result<{ slug: string; ownerToken: string }>> {
  const now = req.now ?? Date.now();
  if (input.ageConfirmed !== true) return fail(400, "age_required", "Devam etmek için 18 yaşından büyük olduğunu onaylamalısın.");
  const theme = typeof input.themeId === "string" ? getTheme(input.themeId) : undefined;
  if (!theme) return fail(400, "bad_theme", "Tema bulunamadı.");
  if (!isValidAnswers(theme, input.answers)) return fail(400, "bad_answers", "Cevaplar eksik ya da geçersiz.");
  if (!isValidRatings(input.selfRatings)) return fail(400, "bad_ratings", RATINGS_MSG);
  if (await limited(`create:${hashIdentifier("ip", req.ip)}`, RATE_LIMITS.createTestPerIp, now)) {
    return fail(429, "rate_limited", RATE_MSG);
  }
  const store = await getStore();
  const ownerToken = newOwnerToken();
  const doc: TestDoc = {
    slug: newSlug(),
    themeId: theme.id,
    answers: input.answers,
    archetypeId: computeArchetype(theme, input.answers),
    selfRatings: input.selfRatings,
    ownerTokenHash: hashToken(ownerToken),
    status: "open",
    responseCount: 0,
    reportCount: 0,
    compareShared: false,
    createdAt: now,
    expiresAt: now + RETENTION_MS,
  };
  await store.createTest(doc);
  await logEvent("test_complete", { themeId: theme.id, slug: doc.slug }, req);
  return ok({ slug: doc.slug, ownerToken });
}

export async function loadTest(slug: string) {
  if (!SLUG_RE.test(slug)) return null;
  const store = await getStore();
  const test = await store.getTest(slug);
  if (!test) return null;
  const theme = getTheme(test.themeId);
  if (!theme) return null;
  return { test, theme, store };
}

export async function getPublicTest(slug: string): Promise<Result<PublicTest>> {
  const loaded = await loadTest(slug);
  if (!loaded) return fail(404, "not_found", "Bu link bulunamadı ya da süresi doldu.");
  return ok(await publicFromLoaded(loaded));
}

async function publicFromLoaded(loaded: { test: TestDoc; theme: Theme; store: Store }): Promise<PublicTest> {
  const { test, theme, store } = loaded;
  let comparisonHeadline: string | null = null;
  if (test.compareShared && isUnlocked(test.responseCount)) {
    comparisonHeadline = computeComparison(test, theme, await store.listResponses(test.slug)).headline;
  }
  return toPublicTest(test, theme, comparisonHeadline);
}

export async function submitResponse(
  slug: string,
  input: { ratings?: unknown; archetypeGuess?: unknown; note?: unknown; ageConfirmed?: unknown },
  req: Requester,
): Promise<Result<{ noteAccepted: boolean }>> {
  const now = req.now ?? Date.now();
  const loaded = await loadTest(slug);
  if (!loaded) return fail(404, "not_found", "Bu link bulunamadı ya da süresi doldu.");
  const { test, theme, store } = loaded;
  if (test.status === "frozen") return fail(423, "frozen", "Bu link sahibi tarafından donduruldu, yeni yanıt alınmıyor.");
  if (input.ageConfirmed !== true) return fail(400, "age_required", "Devam etmek için 18 yaşından büyük olduğunu onaylamalısın.");
  if (!isValidRatings(input.ratings)) return fail(400, "bad_ratings", RATINGS_MSG);
  if (typeof input.archetypeGuess !== "string" || !theme.archetypes.some((a) => a.id === input.archetypeGuess)) {
    return fail(400, "bad_guess", "Sence hangisi olduğunu seç.");
  }
  const note = typeof input.note === "string" ? input.note.normalize("NFC").trim() : "";
  if ([...note].length > NOTE_MAX_LENGTH) {
    return fail(422, "moderation", `Not en fazla ${NOTE_MAX_LENGTH} karakter olabilir.`);
  }

  const ipHash = hashIdentifier("ip", req.ip);
  const deviceHash = hashIdentifier("device", req.deviceId);
  if (
    (await limited(`resp:${ipHash}`, RATE_LIMITS.responsePerIp, now)) ||
    (await limited(`resp:${ipHash}:${slug}`, RATE_LIMITS.responsePerIpPerTest, now))
  ) {
    return fail(429, "rate_limited", RATE_MSG);
  }

  let flags: string[] | undefined;
  if (note) {
    const mod = await moderateNote(note);
    if (!mod.allowed) {
      // Red metni saklanmaz; kullanıcıya yalnızca genel mesaj, eşleşen veri yok, neden kodu dönülmez.
      return fail(422, "moderation", REJECT_NOTE_MESSAGE);
    }
    if (mod.flags.length) flags = mod.flags;
  }

  try {
    await store.addResponse({
      id: newId(),
      slug,
      ratings: input.ratings,
      archetypeGuess: input.archetypeGuess,
      note: note || null,
      noteStatus: note ? "approved" : "none",
      flags,
      deviceHash,
      ipHash,
      createdAt: now,
      expiresAt: test.expiresAt,
    });
  } catch (e) {
    if (e instanceof DuplicateResponseError) {
      return fail(409, "duplicate", "Bu teste bu cihazdan zaten yanıt verdin.");
    }
    throw e;
  }
  await logEvent("friend_response", { themeId: test.themeId, slug }, req);
  return ok({ noteAccepted: Boolean(note) });
}

async function ownerLoad(slug: string, token: string | null) {
  const loaded = await loadTest(slug);
  if (!loaded) return { error: fail(404, "not_found", "Test bulunamadı ya da süresi doldu.") } as const;
  if (!verifyToken(token, loaded.test.ownerTokenHash)) {
    return { error: fail(403, "forbidden", "Bu sonuç bu cihazda kayıtlı değil.") } as const;
  }
  return loaded;
}

export interface OwnerPayload {
  test: PublicTest;
  selfRatings: [number, number, number];
  view: OwnerView;
  expiresAt: number;
}

export async function getOwnerView(slug: string, token: string | null): Promise<Result<OwnerPayload>> {
  const loaded = await ownerLoad(slug, token);
  if ("error" in loaded) return loaded.error;
  const { test, theme, store } = loaded;
  const responses = await store.listResponses(slug);
  const comparisonHeadline =
    test.compareShared && isUnlocked(responses.length) ? computeComparison(test, theme, responses).headline : null;
  return ok({
    test: toPublicTest(test, theme, comparisonHeadline),
    selfRatings: test.selfRatings,
    view: buildOwnerView(test, theme, responses),
    expiresAt: test.expiresAt,
  });
}

/** Paylaşım kartı için tek test + (gerekirse) tek yanıt listesi okuması. */
export async function getShareCardData(
  slug: string,
  kind: "result" | "compare",
  ownerToken: string | null,
) {
  const loaded = await loadTest(slug);
  if (!loaded) return { error: fail(404, "not_found", "Bulunamadı") } as const;
  const { test, theme, store } = loaded;
  if (kind === "result") {
    return { test, theme, responses: [] as Awaited<ReturnType<Store["listResponses"]>>, public: toPublicTest(test, theme) };
  }
  const isOwner = verifyToken(ownerToken, test.ownerTokenHash);
  if (!isOwner && !test.compareShared) return { error: fail(404, "not_found", "Bulunamadı") } as const;
  const responses = await store.listResponses(slug);
  if (!isUnlocked(responses.length)) return { error: fail(404, "not_found", "Kilitli") } as const;
  return { test, theme, responses, public: toPublicTest(test, theme, computeComparison(test, theme, responses).headline) };
}

export async function setFrozen(slug: string, token: string | null, frozen: boolean): Promise<Result<{ frozen: boolean }>> {
  const loaded = await ownerLoad(slug, token);
  if ("error" in loaded) return loaded.error;
  await loaded.store.updateTest(slug, { status: frozen ? "frozen" : "open" });
  return ok({ frozen });
}

export async function setCompareShared(slug: string, token: string | null, shared: boolean): Promise<Result<{ shared: boolean }>> {
  const loaded = await ownerLoad(slug, token);
  if ("error" in loaded) return loaded.error;
  if (shared && !isUnlocked(loaded.test.responseCount)) {
    return fail(409, "locked", "Karşılaştırma kartı en az 2 arkadaş yanıtından sonra açılır.");
  }
  await loaded.store.updateTest(slug, { compareShared: shared });
  return ok({ shared });
}

export async function deleteTest(slug: string, token: string | null): Promise<Result<{ deleted: true }>> {
  const loaded = await ownerLoad(slug, token);
  if ("error" in loaded) return loaded.error;
  await loaded.store.deleteTest(slug);
  return ok({ deleted: true });
}

/** Sahip bir notu siler ya da bildirir. İkisinde de not artık gösterilmez; yanıtın puanları sayılmaya devam eder. */
export async function ownerNoteAction(
  slug: string,
  token: string | null,
  responseId: string,
  action: "delete" | "report",
  req: Requester,
): Promise<Result<{ action: string }>> {
  const loaded = await ownerLoad(slug, token);
  if ("error" in loaded) return loaded.error;
  const { store } = loaded;
  const resp = await store.getResponse(slug, responseId);
  if (!resp || resp.noteStatus !== "approved") return fail(404, "not_found", "Not bulunamadı.");
  const now = req.now ?? Date.now();
  await store.updateResponse(slug, responseId, { note: null, noteStatus: action === "delete" ? "deleted" : "reported" });
  if (action === "report") {
    await store.addReport({
      id: newId(), slug, responseId, source: "owner", reason: `Sahip bildirimi: ${resp.note}`, createdAt: now, expiresAt: now + RETENTION_MS,
    });
  }
  return ok({ action });
}

/** Ziyaretçinin bir linki bildirmesi. Eşik aşılınca link otomatik dondurulur. */
export async function reportTest(slug: string, input: { reason?: unknown }, req: Requester): Promise<Result<{ reported: true }>> {
  const now = req.now ?? Date.now();
  const loaded = await loadTest(slug);
  if (!loaded) return fail(404, "not_found", "Bu link bulunamadı.");
  if (await limited(`report:${hashIdentifier("ip", req.ip)}`, RATE_LIMITS.reportPerIp, now)) return fail(429, "rate_limited", RATE_MSG);
  const reason = typeof input.reason === "string" ? input.reason.slice(0, 300) : "belirtilmedi";
  const { store, test } = loaded;
  await store.addReport({ id: newId(), slug, responseId: null, source: "visitor", reason, createdAt: now, expiresAt: now + RETENTION_MS });
  const reportCount = test.reportCount + 1;
  await store.updateTest(slug, { reportCount, ...(reportCount >= AUTO_FREEZE_REPORTS ? { status: "frozen" as const } : {}) });
  return ok({ reported: true });
}

export async function submitComplaint(
  input: { url?: unknown; reason?: unknown; detail?: unknown; contactEmail?: unknown },
  req: Requester,
): Promise<Result<{ id: string }>> {
  const now = req.now ?? Date.now();
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const url = str(input.url, 300);
  const reason = str(input.reason, 100);
  const detail = str(input.detail, 2000);
  const contactEmail = str(input.contactEmail, 200);
  if (!url || !reason || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contactEmail)) {
    return fail(400, "bad_input", "Link, şikayet nedeni ve geçerli bir e-posta adresi gerekli.");
  }
  if (await limited(`complaint:${hashIdentifier("ip", req.ip)}`, RATE_LIMITS.complaintPerIp, now)) return fail(429, "rate_limited", RATE_MSG);
  const store = await getStore();
  const id = newId();
  await store.addComplaint({ id, url, reason, detail, contactEmail, createdAt: now, expiresAt: now + COMPLAINT_RETENTION_MS });
  return ok({ id });
}

const CLIENT_EVENTS: EventName[] = ["test_start", "link_copy", "friend_open"];

export async function logEvent(
  name: EventName,
  ctx: { themeId?: string | null; slug?: string | null },
  req: Requester,
): Promise<void> {
  const now = req.now ?? Date.now();
  if (await limited(`event:${hashIdentifier("ip", req.ip)}`, RATE_LIMITS.eventPerIp, now)) return;
  const store = await getStore();
  await store.addEvent({
    id: newId(), name, themeId: ctx.themeId ?? null, slug: ctx.slug ?? null, createdAt: now, expiresAt: now + RETENTION_MS,
  });
}

export async function logClientEvent(input: { name?: unknown; themeId?: unknown; slug?: unknown }, req: Requester): Promise<Result<{ logged: boolean }>> {
  if (typeof input.name !== "string" || !CLIENT_EVENTS.includes(input.name as EventName)) {
    return fail(400, "bad_event", "Geçersiz olay.");
  }
  const themeId = typeof input.themeId === "string" && getTheme(input.themeId) ? input.themeId : null;
  const slug = typeof input.slug === "string" && SLUG_RE.test(input.slug) ? input.slug : null;
  await logEvent(input.name as EventName, { themeId, slug }, req);
  return ok({ logged: true });
}

/** Basit huni metrikleri. K-faktörü ≈ (arkadaş yanıtı / tamamlanan test). */
export async function getMetrics() {
  const events = await (await getStore()).listEvents();
  const count = (n: EventName) => events.filter((e) => e.name === n).length;
  const completes = count("test_complete");
  const friendResponses = count("friend_response");
  return {
    test_start: count("test_start"),
    test_complete: completes,
    link_copy: count("link_copy"),
    friend_open: count("friend_open"),
    friend_response: friendResponses,
    completion_rate: count("test_start") ? completes / count("test_start") : null,
    friend_response_rate: count("friend_open") ? friendResponses / count("friend_open") : null,
    k_factor_estimate: completes ? friendResponses / completes : null,
  };
}

export async function purgeExpired(now = Date.now()) {
  return (await getStore()).purgeExpired(now);
}
