import { readFile } from "node:fs/promises";
import path from "node:path";

type Font = { name: string; data: ArrayBuffer; weight: 400 | 700; style: "normal" };
let cache: Font[] | null = null;

/** Türkçe karakterleri (ğ, ş, ı, İ) destekleyen DejaVu Sans. Lisans: assets/fonts/DEJAVU_LICENSE.txt */
export async function ogFonts(): Promise<Font[]> {
  if (cache) return cache;
  const dir = path.join(process.cwd(), "assets", "fonts");
  const load = async (f: string) => {
    const b = await readFile(path.join(dir, f));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
  };
  cache = [
    { name: "DejaVu", data: await load("DejaVuSans.ttf"), weight: 400, style: "normal" },
    { name: "DejaVu", data: await load("DejaVuSans-Bold.ttf"), weight: 700, style: "normal" },
  ];
  return cache;
}
