import { describe, expect, it } from "vitest";
import { THEMES } from "@/lib/themes";
import { computeArchetype } from "@/lib/scoring";
import { buildOwnerView, isUnlocked, previewOf } from "@/lib/unlock";
import type { ResponseDoc, TestDoc } from "@/lib/types";

const theme = THEMES[0];
const test: TestDoc = {
  slug: "abcdefghjk", themeId: theme.id, answers: [0, 0, 0, 0, 0, 0, 0, 0], archetypeKey: "a", selfRatings: [5, 2, 4],
  ownerTokenHash: "x", status: "open", responseCount: 0, reportCount: 0, compareShared: false, createdAt: 0, expiresAt: 1e15,
};
const resp = (id: string, ratings: [number, number, number], guess: "a" | "b" | "c" | "d", note: string | null = null): ResponseDoc => ({
  id, slug: test.slug, ratings, archetypeGuess: guess, note, noteStatus: note ? "approved" : "none",
  deviceHash: `dev-${id}`, ipHash: `ip-${id}`, createdAt: 0, expiresAt: 1e15,
});

describe("temalar ve puanlama", () => {
  it("3 tema, her biri 8 soru × 4 seçenek, 4 arketip × 3 iddia, yer tutucu işaretli", () => {
    expect(THEMES).toHaveLength(3);
    for (const t of THEMES) {
      expect(t.placeholder).toBe(true);
      expect(t.questions).toHaveLength(8);
      t.questions.forEach((q) => expect(q.choices).toHaveLength(4));
      expect(t.archetypes.map((a) => a.key).sort()).toEqual(["a", "b", "c", "d"]);
      t.archetypes.forEach((a) => expect(a.claims).toHaveLength(3));
      // her soruda her arketip tam bir kez seçilebilir
      t.questions.forEach((q) => expect(new Set(q.choices.map((c) => c.archetype)).size).toBe(4));
    }
  });
  it("baskın arketip ve eşitlik kuralı", () => {
    const t = THEMES[2]; // kriz-ani: seçenek sırası a,b,c,d
    expect(computeArchetype(t, [3, 3, 3, 3, 3, 0, 0, 0])).toBe("d");
    expect(computeArchetype(t, [0, 0, 1, 1, 2, 2, 3, 3])).toBe("d"); // 2-2-2-2, son cevap d
  });
  it("geçersiz cevapları reddeder", () => {
    expect(() => computeArchetype(THEMES[0], [0, 0, 0])).toThrow();
    expect(() => computeArchetype(THEMES[0], [0, 0, 0, 0, 0, 0, 0, 9])).toThrow();
  });
});

describe("kilit mantığı", () => {
  it("eşik 2 yanıt", () => {
    expect(isUnlocked(0)).toBe(false);
    expect(isUnlocked(1)).toBe(false);
    expect(isUnlocked(2)).toBe(true);
  });

  it("0 yanıt: kilitli, önizleme yok", () => {
    const v = buildOwnerView(test, theme, []);
    expect(v).toMatchObject({ locked: true, responseCount: 0, needed: 2, notePreview: null });
  });

  it("1 yanıt: kilitli, yalnızca kısaltılmış önizleme; puan/not dökümü yok", () => {
    const v = buildOwnerView(test, theme, [resp("r1", [3, 3, 3], "b", "Bence en çok sen kıskanıyorsun ama saklıyorsun")]);
    expect(v.locked).toBe(true);
    if (!v.locked) return;
    expect(v.needed).toBe(1);
    expect(v.notePreview).toBe("Bence en…");
    expect(JSON.stringify(v)).not.toContain("saklıyorsun");
    expect(v).not.toHaveProperty("blindSpot");
    expect(v).not.toHaveProperty("notes");
  });

  it("2 yanıt: açık; kör nokta, oylar, notlar ve karşılaştırma", () => {
    const v = buildOwnerView(test, theme, [
      resp("r1", [1, 4, 4], "b", "Hiç sakin değilsin"),
      resp("r2", [2, 5, 4], "b"),
    ]);
    expect(v.locked).toBe(false);
    if (v.locked) return;
    expect(v.blindSpot.map((r) => [r.self, r.friends, r.gap])).toEqual([[5, 1.5, -3.5], [2, 4.5, 2.5], [4, 4, 0]]);
    expect(v.archetypeVotes.find((a) => a.key === "b")?.votes).toBe(2);
    expect(v.notes).toEqual([{ id: "r1", text: "Hiç sakin değilsin" }]);
    expect(v.comparison.headline).toBe("Ben kendimi Sakin Dedektif sandım, arkadaşlarım Romantik Alarm dedi.");
    expect(v.comparison.biggestGap?.gap).toBe(-3.5);
  });

  it("silinen ve bildirilen notlar gösterilmez; kimlik alanları sızmaz", () => {
    const r1 = { ...resp("r1", [3, 3, 3], "a", null), noteStatus: "deleted" as const };
    const r2 = { ...resp("r2", [3, 3, 3], "a", null), noteStatus: "reported" as const };
    const v = buildOwnerView(test, theme, [r1, r2]);
    const json = JSON.stringify(v);
    expect(v.locked).toBe(false);
    if (v.locked) return;
    expect(v.notes).toEqual([]);
    expect(v.comparison.sameArchetype).toBe(true);
    expect(json).not.toMatch(/deviceHash|ipHash|dev-r1|ip-r1|createdAt/);
  });

  it("önizleme kısaltması", () => {
    expect(previewOf("kısa")).toBe("kısa");
    expect(previewOf("üç kelimelik not")).toBe("üç kelimelik…");
  });
});
