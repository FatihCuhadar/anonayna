# Aynan — MVP iskeleti (yerel)

**Aynan** (senin ayna'n): kayıtsız, mobil öncelikli PWA. 90 saniyelik test + anonim arkadaş değerlendirme oyunu.

- Repo / klasör adı: `anonayna` (değişmez)
- Resmi ürün adı (arayüz): **Aynan**
- Hedef adres: `https://aynan.vercel.app` (henüz yayınlanmadı)
- Yedek Vercel isimleri (yalnızca belge): `gizliayna.vercel.app`, `masketest.vercel.app`
- Plan: [`../TEKNIK_PLAN.md`](../TEKNIK_PLAN.md)
- Tema kaynağı: [`../themes.json`](../themes.json) (uygulama `content/themes.json` kopyasını yükler)

> **Durum:** Yalnızca yerel geliştirme. GitHub push, deploy, ücretli API ve ödeme **yok**. Şimdilik sıfır masraf.

## Akış

1. **Ana sayfa (`/`)**: 3 temadan biri seçilir ve 18+ beyanı verilir.
   Temalar: *Aşk ve Kıskançlık Masken* (`ask-kiskanclik`), *Arkadaş Grubundaki Rolün* (`grup-rolu`), *Kriz Anı Testi* (`kriz-ani`).
2. **Test (`/test/{tema}`)**: 8 soru × 4 şık. Şık puanları toplanır, en yüksek arketip (5 aday) kazanır; eşitlikte `archetypes` dizisinde önce gelen.
3. **Öz değerlendirme ve arkadaş puanı:** 3 iddia, ölçek `uyum4` — Aynen öyle (3), Biraz öyle (2), Pek değil (1), Hiç alakası yok (0).
4. **Sonuç paneli (`/sonuc/{slug}`)** ve kısa link `/t/{slug}`. Story 9:16 ve X 16:9 PNG + OG. `owner_token` tarayıcıda, sunucuda yalnızca hash.
5. **Arkadaş:** hesapsız 3 iddia + “sence hangisi?” + isteğe bağlı ≤140 karakter not (önce moderasyon).
6. **Kilit:** 2 yanıtla kör nokta grafiği ve “Ben kendimi X sandım, arkadaşlarım Y dedi” kartı açılır.

## Güvenlik ve hukuk

| Konu | Uygulama |
|---|---|
| Moderasyon | Kural filtresi **her zaman** zorunludur (LLM kapalıyken, anahtar yokken ve 429'da da). Küfür (maskeli/boşluklu), kimlik hedefli hakaret, tehdit, telefon `(?:\+90\|0)\s*5\d{2}…`, e-posta, IBAN, TCKN adayı, `@kullanıcıadı`, instagram.com / t.me / wa.me / tiktok.com. |
| Hafif sözler | `salak` / `aptal` gibi sözler **yayınlanır**, yalnızca iç kayıtta işaretlenir. |
| Kullanıcı mesajı | Reddedilen notta yalnızca “Bu not yayınlanamaz.” Eşleşen veri ve neden kodu dönülmez. |
| LLM kancası | Varsayılan **kapalı**. Sağlayıcı: **Groq** (OpenAI uyumlu). Model: `GROQ_MODEL` (varsayılan `openai/gpt-oss-safeguard-20b`, alternatif `openai/gpt-oss-20b`). `GROQ_API_KEY` yoksa gerçek çağrı yapılmaz. Gemini varsayılan değildir. Etkin + 429/hata → not reddedilir (fail-closed). |
| Sahte mesaj / “kim yazdı” | Yok ve satılmaz. |
| Rate limit | IP/cihaz hash'i; teste cihaz başına tek yanıt. |
| Saklama | **14 gün.** `expiresAt` alanı vardır; **Firestore TTL kullanılmaz** (faturalandırma / Blaze riski). Okurken süresi dolan kayıt silinir veya gizlenir. Günlük temizlik: `/api/cron/purge` (normal silmeler). |
| Firestore kuralları | İstemciye tamamen kapalı. Erişim Vercel route handler + Admin SDK. **Firebase Functions yok.** |
| KVKK / 5651 | `/kvkk`, `/kosullar`, `/sikayet` — **TASLAK**, 14 gün metne işlendi. |
| Ödeme | Yok. Stub `/api/payments/shadow-report` her zaman 501. |

## Kurulum

Gereksinimler: Node.js 20+ (24 ile denendi), npm. E2E için Chrome (`/usr/bin/google-chrome` veya `CHROME_PATH`).

```bash
cd /workspace/anonayna/app
npm install
cp .env.example .env.local
npm run dev          # http://localhost:3000 (bellek-içi depo)
npm run build && npm start
```

```bash
npm test             # Vitest
npm run test:e2e     # Playwright; ekran görüntüleri ../ekran-goruntuleri/
npm run test:all     # lint + typecheck + birim + build + e2e
```

### Ortam değişkenleri

Ayrıntı: `.env.example`. Özet:

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Üretimde `https://aynan.vercel.app` |
| `HASH_SALT` | yerel tuz | **Üretimde değiştir** |
| `STORE` | boş | `memory` ile belleği zorlar |
| `FIRESTORE_EMULATOR_HOST` / `FIREBASE_PROJECT_ID` | boş | Emulator (Java 11+) |
| `FIREBASE_SERVICE_ACCOUNT` veya `FIREBASE_PROJECT_ID` + `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY` | boş | Üretim Firestore (Spark, Vercel env) |
| `LLM_MODERATION_ENABLED` | `false` | Groq kancası |
| `GROQ_API_KEY` / `GROQ_MODEL` | boş / safeguard-20b | Anahtar yoksa çağrı yok |
| `ADMIN_SECRET` | boş | `/api/admin/*` |
| `CRON_SECRET` | boş | Vercel Cron → `/api/cron/purge` |

## Vercel Cron (Hobby) — günlük temizlik

**Uygun ve ücretsiz kotaya dahildir**, şu sınırlarla:

- Hobby planında cron **günde en fazla 1 kez** çalışır; daha sık ifade deploy'u bozar.
- Saat hassasiyeti **±59 dakika**. `vercel.json` içinde `15 0 * * *` (00:15 UTC, Türkiye saatiyle yaklaşık 03:15; fiilen 03:15–04:14 aralığında).
- Çağrı, Vercel Function kotasına (Hobby: 1 milyon çağrı / ay) dahildir. Günde bir temizlik bu kotayı etkilemez.
- Hobby **ticari olmayan / kişisel** kullanım içindir. Şimdilik ödeme olmadığı için uygun; ileride ücretli ürün olursa Pro gerekir.

`CRON_SECRET` tanımlıysa Vercel `Authorization: Bearer <CRON_SECRET>` gönderir. Tanımsızsa cron ucu 404 döner (yanlışlıkla açık temizlik olmasın).

## Ücretsiz yayın rehberi (şimdilik yayınlama)

Hedef: **Vercel Hobby + Firebase Spark**, sıfır masraf. Bu adımlar Fatih'in hesaplarıyla, onayından sonra yapılır. Bu kutudan push / deploy / hesap açma yapılmaz.

### Kota notları

- **Vercel Hobby (ücretsiz, ticari olmayan kullanım):** 1 milyon function çağrısı / ay, 100 GB data transfer, 4 CPU-saat, günlük cron. Kota aşılırsa dönem sonuna kadar durur; kart çekilmez. Ticari satış başlarsa Pro gerekir.
- **Firebase Spark (ücretsiz):** Firestore **günlük** 50.000 okuma, 20.000 yazma, 20.000 silme; 1 GB depolama. Cloud Functions ve Blaze **gerekmez**. TTL özelliği açılmamalıdır (silme faturası / Blaze riski).
- Tahmini okuma: bir sonuç paneli ≈ 2 okuma (test + yanıt listesi); paylaşım kartı sonuçta 1, karşılaştırmada 2. Viral olursa Spark tavanı dar gelebilir — o zaman büyüme kararı ayrıca alınır.

### Fatih'in yapması gerekenler

1. [vercel.com](https://vercel.com) üzerinde ücretsiz **Hobby** hesabı (ticari olmayan kullanım).
2. [Firebase](https://console.firebase.google.com) üzerinde ücretsiz **Spark** projesi; yalnızca Firestore (Native). Functions, Blaze, ücretli API, fatura hesabı açma.
3. Firestore kurallarını ve (boş) index dosyasını yükle: `firebase.json`, `firestore.rules`, `firestore.indexes.json`. TTL **açma**.
4. Bir **servis hesabı** oluştur (Project settings → Service accounts). JSON'u yalnızca Vercel ortam değişkenlerine koy; repoya, sohbete veya ekran görüntüsüne yapıştırma.
5. GitHub'da özel repo (klasör adı `anonayna` kalabilir) — bu ortamdan push yapılmaz; Fatih bağlar.
6. Vercel projesini GitHub'a bağla. Üretim domain'i olarak `aynan.vercel.app` al (doluysa yedek: `gizliayna` veya `masketest`). Özel alan adı şimdilik alma (masraf).
7. Vercel proje env'leri (Production + Preview):
   - `NEXT_PUBLIC_SITE_URL=https://aynan.vercel.app`
   - `HASH_SALT` (uzun, rastgele)
   - `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (veya `FIREBASE_SERVICE_ACCOUNT`)
   - `CRON_SECRET` (rastgele; Vercel Cron bunu kullanır)
   - `ADMIN_SECRET` (isteğe bağlı, elle temizlik / metrik)
   - LLM şimdilik kapalı bırak (`LLM_MODERATION_ENABLED` tanımlama). İleride ücretsiz Groq katmanı denenecekse `GROQ_API_KEY` ayrı onayla eklenir.
8. İlk deploy'dan sonra `https://aynan.vercel.app` üzerinde bir test çöz, süresi dolmamış bir linkin açıldığını ve `/kvkk` metnindeki 14 günü kontrol et.
9. Hukukçu onayı ve veri sorumlusu / yer sağlayıcı bilgileri hâlâ eksik; yayından önce tamamlanmalı.
10. Ödeme hesabı (Iyzico / Stripe) **açılmayacak**.

## Bilinen eksikler

- Firestore adaptörü emulator'a karşı test edilmedi (bu kutuda Java yok). Akış bellek-içi depoyla doğrulandı.
- Cihaz kurtarma (magic link) yok.
- Rate limit sayaçları bellek-içi depoda süreç başına; üretimde Firestore transaction kullanılır.
- KVKK / 5651 metinleri taslak.
- Bildirilen içerikler için yönetici inceleme paneli yok.
- `themes.json` içeriğinde düzeltilmesi gereken yazım sorunları var (şema geçerli; aşağıya bak).

## themes.json — içerik notları

Şema uyumlu: 3 tema, 8×4, 5 arketip, 3 iddia, `scaleId: uyum4`. Yer tutucu değil. Aşağıdaki yazım / dil sorunları dosyaya **dokunulmadan** bırakıldı:

| Konum | Metin | Not |
|---|---|---|
| `ask-kiskanclik` açıklama | “nasıl bir typo'sun?” | Muhtemel “type” / “tip'sin” yazımı; bilinçli bir oyun değilse düzeltilmeli. |
| `kriz-ani` açıklama | “kriz typo'n çıksın” | Aynı sorun, tutarlı. |
| `ask-kiskanclik` q3.b | “profili biraz eviririm” | Anlam bulanık; muhtemel “evirip çeviririm”. |
| `ask-kiskanclik` q3.c | “Espirili, … nabız ölçülür” | “Esprili”; “nabız ölçerim” daha doğal. |
| `ask-kiskanclik` q5.c | “ertesi günü alırırım” | “alırım” olmalı. |
| `grup-rolu` q1.d | “ayarlar centlerim” | “ayarlar merkezim”. |
| `kriz-ani` / `plan_b` | “taşırısın” | “taşırsın”. |
| `kriz-ani` q1 | “indiniz. İlk cümlein?” | “indin” (tekil sen) / “İlk cümlen?” |
| `kriz-ani` q8.c | “Olurunu anlatılacak hikâyeye çeviririm” | “Olanı …” daha doğru. |
| `kriz-ani` / `gozlemci` | En yüksek toplanabilir puan 10 (diğerleri 13–16) | Şema hatası değil; bu arketip biraz daha zor çıkar. |

Uygunsuz (küfür, nefret, cinsel) ifade görülmedi. İdialar tema düzeyinde (arketipe özel değil); bu, karşılaştırma için tutarlı.

## Bekleyen / bilinçli ertelenenler

Fikir Botu karar verdi, uygulandı: ad **Aynan**, temalar `themes.json`, saklama 14 gün (TTL yok), kural filtresi zorunlu, Groq kancası kapalı, ödeme yok, sıfır masraf.

Hâlâ Fatih'te: Vercel + Firebase hesapları ve yayın (yukarıdaki liste), hukukçu metinleri, `themes.json` yazım düzeltmeleri, ileride LLM / ücretli rapor istenirse ayrı onay.
