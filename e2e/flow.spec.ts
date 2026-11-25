import { test, expect, type Browser, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

/**
 * Uçtan uca akış: tema + 18+ → 8 soru → öz puan → sonuç/link → arkadaş 1 (moderasyon reddi, sonra kabul)
 * → kilitli önizleme → arkadaş 2 → kilit açılır (kör nokta + karşılaştırma) → not silme → link dondurma.
 * Ekran görüntüleri: ../ekran-goruntuleri/
 */
const SHOTS = path.resolve(__dirname, "..", "..", "ekran-goruntuleri");
fs.mkdirSync(path.join(SHOTS, "kartlar"), { recursive: true });
const imagesLoaded = (page: Page) =>
  page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 20_000 });
const shot = (page: Page, name: string) => page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });

async function friendSubmit(browser: Browser, link: string, opts: { ratings: number[]; guess: string; note?: string; shotPrefix?: string }) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(link);
  await expect(page.getByText("Arkadaşın kendini şöyle görüyor:")).toBeVisible();
  if (opts.shotPrefix) await shot(page, `${opts.shotPrefix}-arkadas-formu`);
  for (let i = 0; i < 3; i++) {
    await page.locator(`[data-claim="${i}"] [data-rating="${opts.ratings[i]}"]`).click();
  }
  await page.locator(`[data-guess="${opts.guess}"]`).click();
  await page.locator('input[name="age18"]').check();
  return { ctx, page };
}

test("Aynan uçtan uca akış", async ({ browser, request }) => {
  // --- Sahip: tema seçimi + 18+
  const ownerCtx = await browser.newContext({ permissions: ["clipboard-read", "clipboard-write"] });
  const owner = await ownerCtx.newPage();
  await owner.goto("/");
  await expect(owner.getByRole("heading", { name: /Kendini nasıl görüyorsun/ })).toBeVisible();
  const startBtn = owner.getByRole("button", { name: /Teste başla/ });
  await expect(startBtn).toBeDisabled();
  await owner.locator('[data-theme="grup-rolu"]').click();
  await owner.locator('input[name="age18"]').check();
  await shot(owner, "01-ana-sayfa-tema-secimi");
  await startBtn.click();

  // --- 8 soru
  await owner.waitForURL("**/test/grup-rolu");
  await expect(owner.getByText("Soru 1/8")).toBeVisible();
  await shot(owner, "02-test-soru");
  const picks = [1, 1, 1, 1, 1, 1, 1, 1]; // Kaos Pilotu
  for (let i = 0; i < 8; i++) {
    await expect(owner.getByText(`Soru ${i + 1}/8`)).toBeVisible();
    await owner.locator(`[data-choice="${picks[i]}"]`).click();
  }

  // --- öz puan
  await expect(owner.getByText("Son adım: kendine dürüst puan ver")).toBeVisible();
  const selfRatings = [3, 0, 3];
  for (let i = 0; i < 3; i++) await owner.locator(`[data-claim="${i}"] [data-rating="${selfRatings[i]}"]`).click();
  await shot(owner, "03-sonuc-oz-puan");
  await owner.getByRole("button", { name: "Kartımı ve linkimi oluştur" }).click();

  // --- sonuç paneli (kilitli)
  await owner.waitForURL("**/sonuc/*");
  await expect(owner.getByTestId("archetype")).toHaveText("Kaos Pilotu");
  await expect(owner.getByTestId("locked")).toContainText("0/2 arkadaş yanıtladı");
  const link = (await owner.getByTestId("share-link").innerText()).trim();
  expect(link).toMatch(/\/t\/[a-z2-9]{10}$/);
  const slug = link.split("/t/")[1];
  await owner.getByTestId("copy-link").click();
  await imagesLoaded(owner);
  await shot(owner, "04-sonuc-paneli-paylasim");

  // --- Arkadaş 1: önce moderasyona takılan not, sonra kabul
  const f1 = await friendSubmit(browser, link, { ratings: [0, 3, 3], guess: "terapist", shotPrefix: "05" });
  await f1.page.locator('textarea[name="note"]').fill("Ahmet bana söyledi, ara 0532 123 45 67");
  await f1.page.getByRole("button", { name: "Anonim gönder" }).click();
  await expect(f1.page.getByTestId("friend-error")).toHaveText("Bu not yayınlanamaz.");
  await expect(f1.page.getByTestId("friend-error")).not.toContainText("0532");
  await shot(f1.page, "06-moderasyon-reddi");
  await f1.page.locator('textarea[name="note"]').fill("Grupta en sakin sen değilsin, kabul et :)");
  await f1.page.getByRole("button", { name: "Anonim gönder" }).click();
  await expect(f1.page.getByTestId("friend-done")).toContainText("Notun da kontrolden geçti");
  await shot(f1.page, "07-arkadas-tesekkur");
  // aynı cihaz ikinci kez yanıt veremez
  const dup = await f1.page.evaluate(async (s) => {
    const r = await fetch(`/api/tests/${s}/responses`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ratings: [1, 1, 1], archetypeGuess: "org", ageConfirmed: true }),
    });
    return r.status;
  }, slug);
  expect(dup).toBe(409);
  await f1.ctx.close();

  // --- Sahip: 1/2, kısaltılmış önizleme
  await owner.reload();
  await expect(owner.getByTestId("locked")).toContainText("1/2 arkadaş yanıtladı");
  await expect(owner.getByTestId("locked")).toContainText("Grupta en…");
  await expect(owner.getByText("kabul et :)")).toHaveCount(0);
  await shot(owner, "08-sahip-kilitli-onizleme");

  // --- Arkadaş 2
  const f2 = await friendSubmit(browser, link, { ratings: [0, 3, 3], guess: "terapist" });
  await f2.page.locator('textarea[name="note"]').fill("Planları hep sen bozuyorsun ama iyi ki varsın");
  await f2.page.getByRole("button", { name: "Anonim gönder" }).click();
  await expect(f2.page.getByTestId("friend-done")).toBeVisible();
  await f2.ctx.close();

  // --- Sahip: kilit açık
  await owner.reload();
  await expect(owner.getByTestId("blindspot")).toBeVisible();
  await expect(owner.getByTestId("blindspot")).toContainText("Fark: -3");
  await expect(owner.getByTestId("notes")).toContainText("Gizli notlar (2)");
  await expect(owner.getByTestId("compare")).toContainText("Ben kendimi Kaos Pilotu sandım, arkadaşlarım Grup Terapisti dedi.");
  await owner.getByRole("button", { name: "Karşılaştırmayı linkimde göster" }).click();
  await expect(owner.getByText("Karşılaştırma linkinde herkese açık.")).toBeVisible();
  await expect(owner.locator('img[alt="Karşılaştırma kartı"]')).toBeVisible();
  await imagesLoaded(owner);
  await shot(owner, "09-sahip-kilit-acik-kor-nokta");

  // --- not silme
  await owner.getByTestId("notes").getByRole("button", { name: "Sil" }).first().click();
  await expect(owner.getByTestId("notes")).toContainText("Gizli notlar (1)");

  // --- link dondurma
  await owner.getByTestId("freeze").click();
  await expect(owner.getByText("Bu link donduruldu. Yeni yanıt alınmıyor.")).toBeVisible();
  const f3ctx = await browser.newContext();
  const f3 = await f3ctx.newPage();
  await f3.goto(link);
  await expect(f3.getByText("Bu link sahibi tarafından donduruldu")).toBeVisible();
  await expect(f3.getByText("Ben kendimi Kaos Pilotu sandım")).toBeVisible();
  await shot(f3, "10-dondurulmus-link");
  await f3ctx.close();

  // --- OG meta ve kart PNG'leri
  const html = await (await request.get(`/t/${slug}`)).text();
  expect(html).toContain(`/api/og/${slug}?format=x&amp;kind=compare`);
  for (const [kind, format] of [["result", "story"], ["result", "x"], ["compare", "story"], ["compare", "x"]] as const) {
    const res = await request.get(`/api/og/${slug}?kind=${kind}&format=${format}`);
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
    fs.writeFileSync(path.join(SHOTS, "kartlar", `${kind === "result" ? "sonuc" : "karsilastirma"}-${format === "story" ? "story-9x16" : "x-16x9"}.png`), await res.body());
  }

  // --- yasal sayfalar
  await owner.goto("/kvkk");
  await expect(owner.getByRole("heading", { name: "KVKK Aydınlatma Metni" })).toBeVisible();
  await shot(owner, "11-kvkk");
  await owner.goto("/sikayet");
  await owner.locator("#url").fill(link);
  await owner.locator("#email").fill("sikayet@example.com");
  await owner.getByRole("button", { name: "Şikayeti gönder" }).click();
  await expect(owner.getByText("Şikayetin alındı")).toBeVisible();
  await shot(owner, "12-sikayet-5651");
  await ownerCtx.close();
});

test("18+ beyanı olmadan teste girilemez", async ({ page }) => {
  await page.goto("/test/kriz-ani");
  await page.waitForURL("**/?tema=kriz-ani");
  await expect(page.getByRole("button", { name: /Teste başla/ })).toBeDisabled();
});
