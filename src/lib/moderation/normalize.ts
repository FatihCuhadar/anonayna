const FOLD: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i" };

/** Türkçe kurallarına göre küçük harf (İ→i, I→ı). */
export function lowerTr(s: string): string {
  return s.toLocaleLowerCase("tr-TR");
}

/** Küçük harf + Türkçe karakterleri ASCII'ye katlar. */
export function fold(s: string): string {
  return lowerTr(s).replace(/[çğıöşüâîû]/g, (c) => FOLD[c] ?? c);
}

/** Sözcüklere böler (Türkçe harfler korunur, kesme işareti ayırıcıdır). */
export function tokens(s: string): string[] {
  return lowerTr(s)
    .split(/[^a-zçğıöşüâîû0-9]+/i)
    .filter(Boolean);
}

/** Ayırıcıları ve leetspeak'i çözer, tekrar eden harfleri tekler: "s.i.k.t.i.r" / "s1kt1rrr" → "siktir". */
export function compact(s: string): string {
  const folded = fold(s)
    .split("")
    .map((c) => LEET[c] ?? c)
    .join("")
    .replace(/[^a-z]/g, "");
  return folded.replace(/(.)\1+/g, "$1");
}
