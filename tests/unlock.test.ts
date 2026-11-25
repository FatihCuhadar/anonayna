import { describe, expect, it } from "vitest";
import { THEMES, UYUM4, getTheme } from "@/lib/themes";
import { computeArchetype, isValidRatings, tallyScores } from "@/lib/scoring";
import { buildOwnerView, isUnlocked, previewOf } from "@/lib/unlock";
import type { ResponseDoc, TestDoc } from "@/lib/types";

const theme = getTheme("ask-kiskanclik")!;
const allA = [0, 0, 0, 0, 0, 0, 0, 0];
const winner = computeArchetype(theme, allA);

const test: TestDoc = {
  slug: "abcdefghjk",
  themeId: theme.id,
  answers: allA,
  archetypeId: winner,
  selfRatings: [3, 1, 3],
  ownerTokenHash: "x",
  status: "open",
  responseCount: 0,
  reportCount: 0,
  compareShared: false,
  createdAt: 0,
  expiresAt: 1e15,
};

const resp = (id: string, ratings: [number, number, number], guess: string, note: string | null = null): ResponseDoc => ({
  id,
  slug: test.slug,
  ratings,
  archetypeGuess: guess,
  note,
  noteStatus: note ? "approved" : "none",
  deviceHash: `dev-${id}`,
  ipHash: `ip-${id}`,
  createdAt: 0,
  expiresAt: 1e15,
});

describe("temalar ve puanlama (themes.json)", () => {
  it("3 tema, 8×4, 5 arketip, 3 iddia, uyum4, yer tutucu yok", () => {
    expect(THEMES.map((t) => t.id)).toEqual(["ask-kiskanclik", "grup-rolu", "kriz-ani"]);
    expect(UYUM4.map((o) => [o.id, o.value])).toEqual([
      ["aynen", 3],
      ["biraz", 2],
      ["pek_degil", 1],
      ["hic", 0],
    ]);
    for (const t of THEMES) {
      expect(t.questions).toHaveLength(8);
      t.questions.forEach((q) => expect(q.choices).toHaveLength(4));
      expect(t.archetypes).toHaveLength(5);
      expect(t.claims).toHaveLength(3);
      expect(t.claims.every((c) => c.scaleId === "uyum4")).toBe(true);
      expect(t).not.toHaveProperty("placeholder");
    }
  });

  it("şık puanları toplanır; eşitlikte archetypes dizisinde önce gelen kazanır", () => {
    const t = theme;
    expect(computeArchetype(t, allA)).toBe(winner);
    const totals = tallyScores(t, allA);
    expect(Math.max(...Object.values(totals))).toBe(totals[winner]);

    // Sentetik eşitlik: iki arketipe aynı toplam, sırada önce gelen kazanır.
    const fake = {
      ...t,
      archetypes: t.archetypes,
      questions: t.questions.map((q, i) => ({
        ...q,
        choices: q.choices.map((c, ci) =>
          ci === 0
            ? { ...c, scores: { [t.archetypes[0].id]: i === 0 ? 2 : 0, [t.archetypes[1].id]: i === 0 ? 2 : 0 } }
            : c,
        ),
      })),
    };
    expect(computeArchetype(fake, allA)).toBe(t.archetypes[0].id);
  });

  it("uyum4 puanları 0–3, 1–5 geçersiz", () => {
    expect(isValidRatings([3, 2, 0])).toBe(true);
    expect(isValidRatings([1, 5, 3])).toBe(false);
    expect(isValidRatings([3, 2])).toBe(false);
    expect(() => computeArchetype(THEMES[0], [0, 0, 0])).toThrow();
  });
});

describe("kilit mantığı", () => {
  it("eşik 2 yanıt", () => {
    expect(isUnlocked(0)).toBe(false);
    expect(isUnlocked(1)).toBe(false);
    expect(isUnlocked(2)).toBe(true);
  });

  it("0 yanıt: kilitli, önizleme yok", () => {
    expect(buildOwnerView(test, theme, [])).toMatchObject({ locked: true, responseCount: 0, needed: 2, notePreview: null });
  });

  it("1 yanıt: kilitli, yalnızca kısaltılmış önizleme", () => {
    const other = theme.archetypes.find((a) => a.id !== test.archetypeId)!.id;
    const v = buildOwnerView(test, theme, [resp("r1", [2, 2, 2], other, "Bence en çok sen kıskanıyorsun ama saklıyorsun")]);
    expect(v.locked).toBe(true);
    if (!v.locked) return;
    expect(v.needed).toBe(1);
    expect(v.notePreview).toBe("Bence en…");
    expect(JSON.stringify(v)).not.toContain("saklıyorsun");
    expect(v).not.toHaveProperty("blindSpot");
  });

  it("2 yanıt: kör nokta, oylar, notlar ve karşılaştırma", () => {
    const other = theme.archetypes.find((a) => a.id !== test.archetypeId)!;
    const v = buildOwnerView(test, theme, [
      resp("r1", [0, 3, 3], other.id, "Hiç sakin değilsin"),
      resp("r2", [1, 3, 3], other.id),
    ]);
    expect(v.locked).toBe(false);
    if (v.locked) return;
    expect(v.blindSpot.map((r) => [r.self, r.friends, r.gap])).toEqual([
      [3, 0.5, -2.5],
      [1, 3, 2],
      [3, 3, 0],
    ]);
    expect(v.archetypeVotes.find((a) => a.id === other.id)?.votes).toBe(2);
    expect(v.notes).toEqual([{ id: "r1", text: "Hiç sakin değilsin" }]);
    expect(v.comparison.headline).toBe(`Ben kendimi ${theme.archetypes.find((a)=>a.id===test.archetypeId)!.name} sandım, arkadaşlarım ${other.name} dedi.`);
  });

  it("silinen notlar gösterilmez; kimlik alanları sızmaz", () => {
    const r1 = { ...resp("r1", [2, 2, 2], test.archetypeId, null), noteStatus: "deleted" as const };
    const r2 = { ...resp("r2", [2, 2, 2], test.archetypeId, null), noteStatus: "reported" as const };
    const v = buildOwnerView(test, theme, [r1, r2]);
    const json = JSON.stringify(v);
    expect(v.locked).toBe(false);
    if (v.locked) return;
    expect(v.notes).toEqual([]);
    expect(v.comparison.sameArchetype).toBe(true);
    expect(json).not.toMatch(/deviceHash|ipHash|dev-r1|ip-r1|createdAt|flags/);
  });

  it("önizleme kısaltması", () => {
    expect(previewOf("kısa")).toBe("kısa");
    expect(previewOf("üç kelimelik not")).toBe("üç kelimelik…");
  });
});
