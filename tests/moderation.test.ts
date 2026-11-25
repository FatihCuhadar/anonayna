import { afterEach, describe, expect, it } from "vitest";
import { moderateByRules, moderateNote } from "@/lib/moderation";
import { setLlmModeratorForTests } from "@/lib/moderation/llm";

const reasons = (t: string) => moderateByRules(t).reasons;

describe("kural tabanlı moderasyon: kabul edilenler", () => {
  it.each([
    "",
    "Bence sen grubun en komiği ama kendini çok ciddi sanıyorsun",
    "sık sık geç kalıyorsun ama yine de seviyoruz",
    "Kriz anında en sakin sen değilsin, kabul et :)",
    "Mesajlara geç dönüyorsun, bu bir gerçek",
    "Umut ediyorum bir gün planı sen yaparsın",
    "Deniz kenarında en eğlenceli insan sensin",
    "10/10 arkadaş",
  ])("geçer: %s", (t) => {
    const r = moderateByRules(t);
    expect(r.reasons).toEqual([]);
    expect(r.allowed).toBe(true);
  });
});

describe("kural tabanlı moderasyon: reddedilenler", () => {
  it("küfür (düz, leetspeak, ayırıcılı)", () => {
    expect(reasons("siktir git")).toContain("profanity");
    expect(reasons("s.i.k.t.i.r")).toContain("profanity");
    expect(reasons("0r0spu")).toContain("profanity");
    expect(reasons("amk ya")).toContain("profanity");
    expect(reasons("aq")).toContain("profanity");
  });
  it("hakaret", () => {
    expect(reasons("çok aptalsın")).toContain("insult");
    expect(reasons("sen tam bir gerizekalısın")).toContain("insult");
  });
  it("tehdit", () => {
    expect(reasons("seni öldürürüm")).toContain("threat");
    expect(reasons("evini biliyorum")).toContain("threat");
    expect(reasons("kendini öldür")).toContain("threat");
  });
  it("telefon", () => {
    expect(reasons("ara beni 0532 123 45 67")).toContain("phone");
    expect(reasons("+90 (555) 111-22-33")).toContain("phone");
    expect(reasons("5551112233")).toContain("phone");
  });
  it("e-posta ve link ve sosyal hesap", () => {
    expect(reasons("yaz bana ali.k@ornek.com")).toContain("email");
    expect(reasons("benim gmail adresime yaz")).toContain("email");
    expect(reasons("bak www.site.com")).toContain("link");
    expect(reasons("instagramdan yaz")).not.toContain("profanity");
    expect(reasons("insta: kuzey_99")).toContain("social_handle");
    expect(reasons("@kuzey_99 hesabına bak")).toContain("social_handle");
  });
  it("isim", () => {
    expect(reasons("Ahmet seni seviyor")).toContain("name");
    expect(reasons("zeynep'e söyleme")).toContain("name");
    expect(reasons("Mehmetin dediği doğru")).toContain("name");
    expect(reasons("sınıftaki Kuzey Demir seni seviyor")).toContain("name");
    expect(reasons("onun adı neydi")).toContain("name");
  });
  it("ifşa (adres, okul, kimlik, plaka)", () => {
    expect(reasons("adresini herkes biliyor")).toContain("dox");
    expect(reasons("okulu Kadıköy'de")).toContain("dox");
    expect(reasons("tc no 12345678901")).toContain("dox");
    expect(reasons("34 ABC 123 plakalı araba")).toContain("dox");
    expect(reasons("ifşa ediyorum")).toContain("dox");
  });
  it("140 karakter sınırı", () => {
    expect(reasons("a".repeat(141))).toContain("too_long");
    expect(reasons("a".repeat(140))).not.toContain("too_long");
  });
  it("ret mesajı Türkçe ve dolu", () => {
    const r = moderateByRules("0532 123 45 67");
    expect(r.allowed).toBe(false);
    expect(r.message).toMatch(/Telefon/);
  });
});

describe("LLM kancası", () => {
  afterEach(() => setLlmModeratorForTests(undefined));

  it("varsayılan kapalı: yalnızca kurallar çalışır", async () => {
    delete process.env.LLM_MODERATION_ENABLED;
    expect((await moderateNote("harika birisin")).allowed).toBe(true);
  });
  it("etkin ve reddederse not reddedilir", async () => {
    setLlmModeratorForTests({ name: "test", classify: async () => ({ verdict: "reject" }) });
    expect((await moderateNote("harika birisin")).reasons).toEqual(["llm_rejected"]);
  });
  it("etkin ama hata verirse fail-closed", async () => {
    setLlmModeratorForTests({ name: "test", classify: async () => { throw new Error("ağ"); } });
    expect((await moderateNote("harika birisin")).reasons).toEqual(["llm_unavailable"]);
  });
  it("ortam değişkeniyle açılıp sağlayıcı tanımsızsa fail-closed", async () => {
    process.env.LLM_MODERATION_ENABLED = "true";
    try {
      expect((await moderateNote("harika birisin")).allowed).toBe(false);
    } finally {
      delete process.env.LLM_MODERATION_ENABLED;
    }
  });
  it("kurala takılan not LLM'e hiç gönderilmez", async () => {
    let called = false;
    setLlmModeratorForTests({ name: "test", classify: async () => { called = true; return { verdict: "allow" }; } });
    expect((await moderateNote("amk")).allowed).toBe(false);
    expect(called).toBe(false);
  });
});
