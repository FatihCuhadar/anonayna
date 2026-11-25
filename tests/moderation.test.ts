import { afterEach, describe, expect, it, vi } from "vitest";
import { moderateByRules, moderateNote } from "@/lib/moderation";
import { REJECT_NOTE_MESSAGE } from "@/lib/config";
import { createGroqModerator, setLlmModeratorForTests } from "@/lib/moderation/llm";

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
  ])("geçer: %s", (t) => {
    const r = moderateByRules(t);
    expect(r.reasons).toEqual([]);
    expect(r.allowed).toBe(true);
  });

  it("hafif sözler (salak/aptal) reddedilmez, yalnızca işaretlenir", () => {
    const a = moderateByRules("bazen biraz aptal kararlar veriyorsun");
    expect(a.allowed).toBe(true);
    expect(a.flags).toContain("mild_insult");
    expect(a.reasons).toEqual([]);
    const b = moderateByRules("salak ama iyisin");
    expect(b.allowed).toBe(true);
    expect(b.flags).toContain("mild_insult");
  });
});

describe("kural tabanlı moderasyon: reddedilenler", () => {
  it("küfür (düz, leetspeak, maskeli/boşluklu)", () => {
    expect(reasons("siktir git")).toContain("profanity");
    expect(reasons("s.i.k.t.i.r")).toContain("profanity");
    expect(reasons("0r0spu")).toContain("profanity");
    expect(reasons("amk ya")).toContain("profanity");
    expect(reasons("aq")).toContain("profanity");
  });
  it("kimlik hedefli hakaret reddedilir, hafif söz yetmez", () => {
    expect(reasons("ibne")).toContain("identity_attack");
    expect(reasons("pis suriyeli defol")).toContain("identity_attack");
    expect(reasons("çok aptalsın")).not.toContain("identity_attack");
  });
  it("tehdit", () => {
    expect(reasons("seni öldürürüm")).toContain("threat");
    expect(reasons("evini biliyorum")).toContain("threat");
    expect(reasons("kendini öldür")).toContain("threat");
  });
  it("telefon kalıbı (?:\\+90|0)\\s*5\\d{2}...", () => {
    expect(reasons("ara beni 0532 123 45 67")).toContain("phone");
    expect(reasons("+90 532 123 45 67")).toContain("phone");
    expect(reasons("05551112233")).toContain("phone");
    expect(reasons("+90 (555) 111-22-33")).toContain("phone");
  });
  it("e-posta, IBAN, TCKN, sosyal link, @kullanıcıadı", () => {
    expect(reasons("yaz bana ali.k@ornek.com")).toContain("email");
    expect(reasons("benim gmail adresime yaz")).toContain("email");
    expect(reasons("TR33 0006 1005 1978 6457 8413 26")).toContain("iban");
    expect(reasons("TR330006100519786457841326")).toContain("iban");
    expect(reasons("numara 12345678901")).toContain("tckn");
    expect(reasons("bak instagram.com/kuzey")).toContain("link");
    expect(reasons("t.me/birisi")).toContain("link");
    expect(reasons("https://wa.me/905551112233")).toContain("link");
    expect(reasons("tiktok.com/@biri")).toContain("link");
    expect(reasons("@kuzey_99 hesabına bak")).toContain("social_handle");
  });
  it("isim ve ifşa", () => {
    expect(reasons("Ahmet seni seviyor")).toContain("name");
    expect(reasons("zeynep'e söyleme")).toContain("name");
    expect(reasons("sınıftaki Kuzey Demir seni seviyor")).toContain("name");
    expect(reasons("adresini herkes biliyor")).toContain("dox");
    expect(reasons("okulu Kadıköy'de")).toContain("dox");
    expect(reasons("34 ABC 123 plakalı araba")).toContain("dox");
    expect(reasons("ifşa ediyorum")).toContain("dox");
  });
  it("140 karakter sınırı", () => {
    expect(reasons("a".repeat(141))).toContain("too_long");
    expect(reasons("a".repeat(140))).not.toContain("too_long");
  });
  it("kullanıcıya yalnızca genel mesaj, eşleşen veri yok", () => {
    const r = moderateByRules("0532 123 45 67 ve ali@x.com");
    expect(r.allowed).toBe(false);
    expect(r.message).toBe(REJECT_NOTE_MESSAGE);
    expect(r.message).not.toContain("0532");
    expect(r.message).not.toContain("ali@");
    expect(r.message?.toLowerCase()).not.toContain("telefon");
  });
});

describe("LLM kancası (Groq, varsayılan kapalı)", () => {
  afterEach(() => {
    setLlmModeratorForTests(undefined);
    delete process.env.LLM_MODERATION_ENABLED;
    delete process.env.GROQ_API_KEY;
  });

  it("varsayılan kapalı: yalnızca kurallar çalışır", async () => {
    expect((await moderateNote("harika birisin")).allowed).toBe(true);
  });
  it("etkin ama anahtar yoksa gerçek çağrı yapılmaz, kurallar yeter", async () => {
    process.env.LLM_MODERATION_ENABLED = "true";
    delete process.env.GROQ_API_KEY;
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    try {
      const r = await moderateNote("harika birisin");
      expect(r.allowed).toBe(true);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("etkin ve reddederse not reddedilir; mesaj geneldir", async () => {
    setLlmModeratorForTests({ name: "test", classify: async () => ({ verdict: "reject" }) });
    const r = await moderateNote("harika birisin");
    expect(r.reasons).toEqual(["llm_rejected"]);
    expect(r.message).toBe(REJECT_NOTE_MESSAGE);
  });
  it("429 veya hata: fail-closed, kurallar zaten çalışmıştır", async () => {
    setLlmModeratorForTests({ name: "test", classify: async () => { throw new Error("llm_429"); } });
    expect((await moderateNote("harika birisin")).reasons).toEqual(["llm_unavailable"]);
    expect((await moderateNote("amk")).reasons).toContain("profanity"); // kural her zaman
  });
  it("kurala takılan not LLM'e hiç gönderilmez", async () => {
    let called = false;
    setLlmModeratorForTests({ name: "test", classify: async () => { called = true; return { verdict: "allow" }; } });
    expect((await moderateNote("amk")).allowed).toBe(false);
    expect(called).toBe(false);
  });
  it("Groq sağlayıcısı 429'da hata fırlatır (çağrı yapılır)", async () => {
    const fetchImpl = vi.fn(async () => new Response("rate", { status: 429 }));
    const m = createGroqModerator("test-key", "openai/gpt-oss-safeguard-20b", fetchImpl as unknown as typeof fetch);
    await expect(m.classify("selam")).rejects.toThrow("llm_429");
    expect(fetchImpl).toHaveBeenCalled();
    const call = fetchImpl.mock.calls[0] as unknown as [string, { headers: Record<string, string>; body: string }];
    expect(call[0]).toContain("api.groq.com");
    expect(call[1].headers.Authorization).toBe("Bearer test-key");
    expect(JSON.parse(call[1].body).model).toBe("openai/gpt-oss-safeguard-20b");
  });
});
