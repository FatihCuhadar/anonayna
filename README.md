# AnonAyna — MVP iskeleti (yerel)

Kayıtsız, mobil öncelikli bir PWA: 90 saniyelik test + anonim arkadaş değerlendirme oyunu.
Çalışma adı: MaskeTest. Plan: [`../TEKNIK_PLAN.md`](../TEKNIK_PLAN.md).

> **Durum:** Yalnızca bu makinede yerel geliştirme. GitHub reposu, deploy, Firebase Blaze, ücretli API
> ve ödeme **yok**. Tema metinleri **yer tutucudur** (arayüzde "Örnek içerik" rozetiyle işaretli).

## Akış

1. **Ana sayfa (`/`)**: 3 temadan biri seçilir ve 18+ beyanı verilir.
2. **Test (`/test/{tema}`)**: 8 soru çözülür, arketip hesaplanır, sahip 3 iddiaya kendi puanını (1–5) verir.
3. **Sonuç paneli (`/sonuc/{slug}`)**: sonuç kartı, kısa link `/t/{slug}`, link kopyalama ve X/Web Share paylaşımı,
   Story 9:16 ve X 16:9 PNG indirme. `owner_token` tarayıcıda (localStorage) durur, sunucuda yalnızca SHA-256 hash'i saklanır.
4. **Arkadaş sayfası (`/t/{slug}`)**: hesapsız; 3 iddia 1–5 puanlanır, "sence hangisi?" tahmini yapılır,
   isteğe bağlı ≤140 karakter gizli not bırakılır (önce moderasyon). OG/Twitter meta görselleri hazır.
5. **Kilit:** 0–1 yanıtta sahip yalnızca sayacı ve ilk notun kısaltılmış önizlemesini görür. **En az 2 yanıtla**
   tam döküm, "Kendini Sanışın vs. Çevrenin Seni Gördüğü" kör nokta grafiği, arketip oyları ve
   karşılaştırma kartı ("Ben kendimi X sandım, arkadaşlarım Y dedi") açılır. Sahip isterse karşılaştırmayı linkinde
   herkese açar; açmazsa karşılaştırma görseli yalnız token ile alınabilir.

## Güvenlik ve hukuk (MVP'de olanlar)

| Konu | Uygulama |
|---|---|
| Moderasyon | `src/lib/moderation/rules.ts`: küfür (leetspeak/ayırıcıya dayanıklı), hakaret, tehdit, telefon, e-posta, link, sosyal hesap, isim (yaygın Türkçe adlar + "Ad Soyad" kalıbı), ifşa (adres, okul, TC kimlik, plaka). Reddedilen notun metni saklanmaz. |
| LLM kancası | `src/lib/moderation/llm.ts`: **varsayılan kapalı**, sağlayıcı bağlı değil. Açılıp sağlayıcı yoksa veya hata verirse **reddeder (fail-closed)**. |
| Sahte mesaj / "kim yazdı" | Bot ya da sahte not yok. Notlar karıştırılarak, zaman damgası olmadan gösterilir. Cihaz/IP hash'leri asla sahibine dönmez (testlerle doğrulandı). |
| Rate limit | IP hash'i başına: test oluşturma 10/saat, yanıt 30/saat, aynı teste 5/saat; cihaz çerezi başına teste tek yanıt; bildirim ve şikayet sınırlı. |
| Sahip araçları | Not silme, not bildirme (gizlenir + rapor), link dondurma/açma, testi ve tüm notları hemen silme. |
| Ziyaretçi | "Bu linki bildir"; 3 bildirimde link otomatik dondurulur. |
| Saklama | Her kayıtta `expiresAt` = +30 gün. Bellek-içi depo okurken süresi geçeni siler; `/api/admin/purge` toplu temizler. Firestore'da TTL alanları `firestore.indexes.json` içinde. |
| CSRF / başlıklar | Yazma uçlarında Origin kontrolü, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`. |
| Firestore kuralları | `firestore.rules`: istemciye tamamen kapalı. Tüm erişim sunucuda `firebase-admin` ile, yukarıdaki kontrollerden geçerek yapılır. |
| KVKK / 5651 | `/kvkk`, `/kosullar`, `/sikayet` (şikayet formu → `complaints_5651`). Metinler **TASLAK**; hukukçu onayı ve veri sorumlusu bilgileri gerekli. |
| Ödeme | `src/lib/payments.ts` + `/api/payments/shadow-report`: **stub**, her zaman 501 döner. "Kim yazdı" hiçbir pakette satılmaz. |

## Kurulum

Gereksinimler: Node.js 20+ (24 ile denendi), npm. E2E testi için Chrome (`/usr/bin/google-chrome` ya da `CHROME_PATH`).

```bash
cd /workspace/anonayna/app
npm install
cp .env.example .env.local      # isteğe bağlı; varsayılanlarla da çalışır
npm run dev                     # http://localhost:3000 (bellek-içi depo)
```

Üretim build'i:

```bash
npm run build && npm start
```

### Ortam değişkenleri

| Değişken | Varsayılan | Açıklama |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | OG görselleri için mutlak adres |
| `HASH_SALT` | yerel geliştirme tuzu | IP/cihaz hash tuzu. **Üretimde değiştir.** |
| `FIRESTORE_EMULATOR_HOST` | boş | Tanımlıysa Firestore emulator kullanılır |
| `FIREBASE_PROJECT_ID` | `demo-anonayna` | Emulator proje kimliği (`demo-` öneki gerçek projeye bağlanmaz) |
| `STORE` | boş | `memory`: bellek-içi depoyu zorlar |
| `LLM_MODERATION_ENABLED` | `false` | LLM kancası (kapalı) |
| `LLM_MODERATION_PROVIDER` | boş | Henüz uygulanmış sağlayıcı yok |
| `ADMIN_SECRET` | boş | `/api/admin/metrics` ve `/api/admin/purge` için (`x-admin-secret` başlığı). Tanımsızsa uçlar 404 döner. |

### Firestore emulator

Bu makinede **Java olmadığı için emulator çalıştırılamadı**; uygulama otomatik olarak bellek-içi depoya düşer
(veriler sunucu yeniden başlayınca silinir). Java 11+ olan bir makinede:

```bash
npm run emulators          # ayrı terminal: Firestore emulator :8080, UI :4000
npm run dev:emulator       # uygulama emulator'a bağlanır
```

## Testler

```bash
npm test             # Vitest: moderasyon, kilit, puanlama, servis akışı (bellek-içi depo)
npm run test:e2e     # Playwright: build edilmiş uygulamayı :3200'de açar, uçtan uca akış + ekran görüntüleri
npm run test:all     # lint + typecheck + birim + build + e2e
```

E2E testi ekran görüntülerini `../ekran-goruntuleri/` altına, kart PNG'lerini `../ekran-goruntuleri/kartlar/` altına yazar.

## Dizin yapısı

```
src/
  app/                    sayfalar ve API route'ları
    api/tests/...         test oluşturma, herkese açık görünüm, sahip görünümü, yanıt, not işlemleri, ayarlar, bildirim
    api/og/[slug]         paylaşım kartları (Satori/next/og, DejaVu Sans; Türkçe karakter destekli)
    api/complaints        5651 şikayetleri
    api/events            metrik olayları (test_start, link_copy, friend_open)
    api/admin/*           metrikler + temizlik (ADMIN_SECRET)
    api/payments/*        ödeme stub'ı (501)
  components/             istemci bileşenleri (ThemePicker, TestRunner, OwnerDashboard, FriendForm…)
  lib/
    themes.ts             3 YER TUTUCU tema (8 soru × 4 seçenek, 4 arketip × 3 iddia)
    scoring.ts            arketip hesaplama
    moderation/           kural tabanlı filtre + LLM kancası
    unlock.ts             kilit, kör nokta, karşılaştırma
    service.ts            iş kuralları (rate limit, sahiplik, dondurma, silme, metrikler)
    store/                Store arayüzü, bellek-içi depo, Firestore (firebase-admin) adaptörü
tests/                    Vitest birim testleri
e2e/                      Playwright uçtan uca testi
firestore.rules, firestore.indexes.json, firebase.json
```

## Metrikler

Olaylar `events` koleksiyonunda tutulur: `test_start`, `test_complete`, `link_copy`, `friend_open`, `friend_response`.
`/api/admin/metrics` tamamlama oranını, arkadaş yanıt oranını ve K-faktörü tahminini (arkadaş yanıtı / tamamlanan test) döndürür.

## Bilinen eksikler

- **Firestore adaptörü emulator'a karşı test edilmedi** (Java yok). Kod derleniyor; tüm akış bellek-içi depoyla doğrulandı.
- Tema, soru ve arketip metinleri yer tutucu. İçerik kalitesi viral döngünün ana kaldıracı.
- Kural tabanlı isim tespiti sınırlı: liste dışı adlar ve küçük harfle yazılmış "ad soyad" geçebilir. "Can", "Deniz", "Umut" gibi gündelik sözcükle çakışan adlar bilinçli olarak listede değil. LLM katmanı bu boşluğu kapatmak için tasarlandı.
- Cihaz kurtarma (e-posta / magic link) yok. Token yalnız testin çözüldüğü tarayıcıda.
- Rate limit sayaçları bellek-içi depoda süreç başına tutulur. Çok örnekli üretimde Firestore deposu (transaction) kullanılmalı.
- Firestore TTL silmesi gerçek projede ayrıca etkinleştirilmeli. Emulator TTL uygulamaz; `/api/admin/purge` zamanlanmış görevle çağrılmalı.
- KVKK, koşullar ve 5651 metinleri taslak. Veri sorumlusu ve yer sağlayıcı bilgileri boş.
- Bildirilen içerikler için yönetici inceleme paneli yok (kayıtlar `reports` ve `complaints_5651` koleksiyonlarında).
- PWA: manifest, ikonlar ve minimal servis çalışanı (çevrimdışı uyarısı) var. Push bildirimi yok.
- Paylaşım kartı görselleri önbelleğe alınmıyor (Storage yok); her istekte üretiliyor.

## Fatih'in kararını bekleyen maddeler

1. **Resmi ad ve alan adı:** AnonAyna mı, MaskeTest mi? Domain alınacak mı? (masraf)
2. **İlk 3–5 temanın metinleri:** Yer tutucular senin onayladığın metinlerle değişecek.
3. **Magic link / cihaz kurtarma** MVP'ye girsin mi?
4. **Saklama süresi:** 30 gün mü (şu an), yoksa 24–72 saat mi?
5. **Şikayet kayıtlarının saklama süresi** (şu an 1 yıl; hukukçu görüşü gerekli).
6. **LLM moderasyonu:** Gemini Flash ücretsiz katmanla açılsın mı? Ücretli kullanım için tavan ne?
7. **Ödeme sağlayıcısı:** Iyzico mu, Stripe / Lemon Squeezy mi? Faz 2'de mi?
8. **Yayın:** GitHub reposu, Firebase projesi (Spark → Blaze) ve barındırma ne zaman açılacak?
9. **Hukuki metinler:** Veri sorumlusu / yer sağlayıcı bilgileri ve hukukçu onayı.
10. **Bildirim eşiği:** 3 ziyaretçi bildiriminde otomatik dondurma uygun mu?
