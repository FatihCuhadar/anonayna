import { beforeEach, describe, expect, it } from "vitest";
import { MemoryStore, setStoreForTests } from "@/lib/store";
import * as svc from "@/lib/service";
import { REJECT_NOTE_MESSAGE, RETENTION_MS } from "@/lib/config";
import { computeArchetype } from "@/lib/scoring";
import { getTheme } from "@/lib/themes";

let store: MemoryStore;
const owner = { ip: "10.0.0.1", deviceId: "owner-device" };
const friend = (n: number) => ({ ip: `10.0.1.${n}`, deviceId: `friend-${n}` });
const themeId = "grup-rolu";
const theme = getTheme(themeId)!;
const answers = [0, 0, 0, 0, 0, 0, 0, 0];
const self = computeArchetype(theme, answers);
const other = theme.archetypes.find((a) => a.id !== self)!.id;
const base = { ratings: [2, 3, 1] as [number, number, number], archetypeGuess: other, ageConfirmed: true };

async function newTest() {
  const r = await svc.createTest({ themeId, answers, selfRatings: [3, 2, 0], ageConfirmed: true }, owner);
  if (!r.ok) throw new Error(r.message);
  return r.data;
}

beforeEach(() => {
  store = new MemoryStore();
  setStoreForTests(store);
});

describe("uçtan uca servis akışı (bellek-içi depo)", () => {
  it("18+ beyanı olmadan test oluşturulamaz", async () => {
    const r = await svc.createTest({ themeId, answers, selfRatings: [1, 1, 1] }, owner);
    expect(r).toMatchObject({ ok: false, code: "age_required" });
  });

  it("token sunucuda yalnızca hash olarak saklanır", async () => {
    const { slug, ownerToken } = await newTest();
    const doc = store.tests.get(slug)!;
    expect(JSON.stringify(doc)).not.toContain(ownerToken);
    expect(doc.archetypeId).toBe(self);
    expect(slug).toMatch(/^[a-z2-9]{10}$/);
  });

  it("kilit 2 yanıtla açılır, yanlış token reddedilir", async () => {
    const { slug, ownerToken } = await newTest();
    expect(await svc.getOwnerView(slug, "yanlis")).toMatchObject({ ok: false, status: 403 });

    expect((await svc.submitResponse(slug, { ...base, note: "Grubun en komiği sensin" }, friend(1))).ok).toBe(true);
    let v = await svc.getOwnerView(slug, ownerToken);
    expect(v.ok && v.data.view.locked).toBe(true);

    expect((await svc.submitResponse(slug, base, friend(2))).ok).toBe(true);
    v = await svc.getOwnerView(slug, ownerToken);
    expect(v.ok && v.data.view.locked).toBe(false);
    if (v.ok && !v.data.view.locked) {
      expect(v.data.view.notes.map((n) => n.text)).toEqual(["Grubun en komiği sensin"]);
      expect(v.data.view.comparison.friendsArchetype).toBe(theme.archetypes.find((a) => a.id === other)!.name);
      expect(JSON.stringify(v.data.view)).not.toMatch(/deviceHash|ipHash/);
    }
  });

  it("moderasyona takılan not kaydedilmez; mesaj geneldir ve veri sızmaz", async () => {
    const { slug } = await newTest();
    const r = await svc.submitResponse(slug, { ...base, note: "ara 0532 123 45 67" }, friend(1));
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.status).toBe(422);
    expect(r.message).toBe(REJECT_NOTE_MESSAGE);
    expect(JSON.stringify(r)).not.toContain("0532");
    expect(JSON.stringify(r)).not.toContain("phone");
    expect(store.responses.get(slug)!.size).toBe(0);
    expect((await svc.submitResponse(slug, { ...base, note: "sen bir efsanesin" }, friend(1))).ok).toBe(true);
  });

  it("hafif hakaret (salak) notu yayınlanır", async () => {
    const { slug } = await newTest();
    expect((await svc.submitResponse(slug, { ...base, note: "bazen salak şeyler yapıyorsun" }, friend(1))).ok).toBe(true);
    expect([...store.responses.get(slug)!.values()][0].flags).toContain("mild_insult");
  });

  it("aynı cihaz ikinci kez yanıt veremez", async () => {
    const { slug } = await newTest();
    expect((await svc.submitResponse(slug, base, friend(1))).ok).toBe(true);
    expect(await svc.submitResponse(slug, base, { ...friend(1), ip: "10.9.9.9" })).toMatchObject({ status: 409 });
  });

  it("IP başına teste 5 yanıt sınırı", async () => {
    const { slug } = await newTest();
    for (let i = 0; i < 5; i++) {
      expect((await svc.submitResponse(slug, base, { ip: "1.1.1.1", deviceId: `d${i}` })).ok).toBe(true);
    }
    expect(await svc.submitResponse(slug, base, { ip: "1.1.1.1", deviceId: "d6" })).toMatchObject({ status: 429 });
  });

  it("dondurulan link yanıt almaz; sahip çözebilir", async () => {
    const { slug, ownerToken } = await newTest();
    expect((await svc.setFrozen(slug, ownerToken, true)).ok).toBe(true);
    expect(await svc.submitResponse(slug, base, friend(1))).toMatchObject({ status: 423 });
    await svc.setFrozen(slug, ownerToken, false);
    expect((await svc.submitResponse(slug, base, friend(1))).ok).toBe(true);
  });

  it("3 ziyaretçi bildirimi linki otomatik dondurur", async () => {
    const { slug } = await newTest();
    for (let i = 1; i <= 3; i++) await svc.reportTest(slug, { reason: "taciz" }, friend(i));
    expect(store.tests.get(slug)!.status).toBe("frozen");
  });

  it("sahip notu silebilir ve bildirebilir", async () => {
    const { slug, ownerToken } = await newTest();
    await svc.submitResponse(slug, { ...base, note: "birinci not" }, friend(1));
    await svc.submitResponse(slug, { ...base, note: "ikinci not" }, friend(2));
    const [a, b] = [...store.responses.get(slug)!.values()];
    expect((await svc.ownerNoteAction(slug, ownerToken, a.id, "delete", owner)).ok).toBe(true);
    expect((await svc.ownerNoteAction(slug, ownerToken, b.id, "report", owner)).ok).toBe(true);
    const v = await svc.getOwnerView(slug, ownerToken);
    expect(v.ok && !v.data.view.locked && v.data.view.notes).toEqual([]);
    expect(store.reports).toHaveLength(1);
    expect(await svc.ownerNoteAction(slug, "yanlis", a.id, "delete", owner)).toMatchObject({ status: 403 });
  });

  it("karşılaştırma kartı yalnızca kilit açıkken ve sahip paylaşınca herkese açık", async () => {
    const { slug, ownerToken } = await newTest();
    expect(await svc.setCompareShared(slug, ownerToken, true)).toMatchObject({ status: 409 });
    await svc.submitResponse(slug, base, friend(1));
    await svc.submitResponse(slug, base, friend(2));
    let pub = await svc.getPublicTest(slug);
    expect(pub.ok && pub.data.comparisonHeadline).toBeNull();
    await svc.setCompareShared(slug, ownerToken, true);
    pub = await svc.getPublicTest(slug);
    expect(pub.ok && pub.data.comparisonHeadline).toMatch(/arkadaşlarım/);
  });

  it("14 gün sonra test ve yanıtlar silinir; sahip hemen de silebilir", async () => {
    const { slug, ownerToken } = await newTest();
    await svc.submitResponse(slug, base, friend(1));
    const now = Date.now() + RETENTION_MS + 1000;
    expect(await svc.purgeExpired(now)).toBeGreaterThanOrEqual(2);
    expect((await svc.getPublicTest(slug)).ok).toBe(false);

    const t2 = await newTest();
    expect((await svc.deleteTest(t2.slug, ownerToken)).ok).toBe(false);
    expect((await svc.deleteTest(t2.slug, t2.ownerToken)).ok).toBe(true);
    expect((await svc.getPublicTest(t2.slug)).ok).toBe(false);
  });

  it("süresi dolan test okurken gizlenir", async () => {
    const { slug } = await newTest();
    store.tests.get(slug)!.expiresAt = Date.now() - 1;
    expect((await svc.getPublicTest(slug)).ok).toBe(false);
  });

  it("geçersiz slug 404 döner", async () => {
    expect(await svc.getPublicTest("../etc")).toMatchObject({ status: 404 });
  });

  it("metrikler ve K-faktörü tahmini", async () => {
    const { slug } = await newTest();
    await svc.logClientEvent({ name: "test_start", themeId }, owner);
    await svc.logClientEvent({ name: "friend_open", slug }, friend(1));
    await svc.submitResponse(slug, base, friend(1));
    expect(await svc.logClientEvent({ name: "friend_response" }, owner)).toMatchObject({ ok: false });
    const m = await svc.getMetrics();
    expect(m).toMatchObject({ test_start: 1, test_complete: 1, friend_open: 1, friend_response: 1, k_factor_estimate: 1 });
  });
});
