import { CLAIM_COUNT, QUESTION_COUNT } from "./config";
import type { ScaleOption, Theme } from "./types";
import raw from "../../content/themes.json";

/** uyum4: Aynen / Biraz / Pek değil / Hiç. Değerler 3, 2, 1, 0. */
export const UYUM4: ScaleOption[] = [
  { id: "aynen", label: "Aynen öyle", short: "Aynen", value: 3 },
  { id: "biraz", label: "Biraz öyle", short: "Biraz", value: 2 },
  { id: "pek_degil", label: "Pek değil", short: "Pek değil", value: 1 },
  { id: "hic", label: "Hiç alakası yok", short: "Hiç", value: 0 },
];

export const UYUM4_VALUES = UYUM4.map((o) => o.value);
export const UYUM4_MAX = Math.max(...UYUM4_VALUES);

const file = raw as unknown as {
  schemaVersion: number;
  product: string;
  locale: string;
  claimScaleDefault: { id: string; options: { id: string; label: string; value: number }[] };
  themes: Theme[];
};

function loadThemes(): Theme[] {
  if (file.schemaVersion !== 1) throw new Error("themes.json: beklenmeyen şema");
  if (file.claimScaleDefault?.id !== "uyum4") throw new Error("themes.json: scaleId uyum4 olmalı");
  const scaleValues = new Set(file.claimScaleDefault.options.map((o) => o.value));
  if (UYUM4.some((o) => !scaleValues.has(o.value))) throw new Error("themes.json: uyum4 değerleri uyumsuz");
  if (file.themes.length !== 3) throw new Error("themes.json: 3 tema bekleniyor");
  for (const t of file.themes) {
    if (!t.id || !t.title || !t.questions || !t.archetypes || !t.claims) {
      throw new Error(`themes.json: eksik alan (${t.id})`);
    }
    if (t.questions.length !== QUESTION_COUNT) throw new Error(`themes.json: ${t.id} 8 soru değil`);
    if (t.archetypes.length !== 5) throw new Error(`themes.json: ${t.id} 5 arketip değil`);
    if (t.claims.length !== CLAIM_COUNT) throw new Error(`themes.json: ${t.id} 3 iddia değil`);
    const archIds = new Set(t.archetypes.map((a) => a.id));
    if (archIds.size !== 5) throw new Error(`themes.json: ${t.id} tekrarlı arketip`);
    for (const q of t.questions) {
      if (q.choices.length !== 4) throw new Error(`themes.json: ${t.id}/${q.id} 4 şık değil`);
      for (const c of q.choices) {
        for (const key of Object.keys(c.scores)) {
          if (!archIds.has(key)) throw new Error(`themes.json: ${t.id}/${q.id} bilinmeyen arketip ${key}`);
        }
      }
    }
    for (const c of t.claims) {
      if (c.scaleId !== "uyum4" || !c.text) throw new Error(`themes.json: ${t.id} iddia hatalı`);
    }
  }
  return file.themes;
}

export const THEMES: Theme[] = loadThemes();

export function getTheme(id: string): Theme | undefined {
  return THEMES.find((t) => t.id === id);
}

export function getArchetype(theme: Theme, id: string) {
  const a = theme.archetypes.find((x) => x.id === id);
  if (!a) throw new Error(`Arketip bulunamadı: ${theme.id}/${id}`);
  return a;
}

export function claimTexts(theme: Theme): [string, string, string] {
  return [theme.claims[0].text, theme.claims[1].text, theme.claims[2].text];
}
