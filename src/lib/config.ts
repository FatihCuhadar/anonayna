/** Ürün sabitleri. Resmi ad "Aynan"; repo/klasör adı anonayna kalır. */
export const PRODUCT_NAME = "Aynan";
export const PRODUCT_TAGLINE = "senin ayna'n";
/** Hedef üretim adresi (henüz yayınlanmadı). Yedekler README'de. */
export const PRODUCT_HOST = "aynan.vercel.app";
export const PRODUCT_URL = "https://aynan.vercel.app";

export const QUESTION_COUNT = 8;
export const CLAIM_COUNT = 3;
export const NOTE_MAX_LENGTH = 140;
export const UNLOCK_MIN_RESPONSES = 2;

/** Karar: 14 gün otomatik silme. Firestore TTL kullanılmaz (faturalandırma riski). */
export const RETENTION_DAYS = 14;
export const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;
/** 5651 şikayet kayıtları ayrı tutulur (hukukçu görüşü bekleniyor). */
export const COMPLAINT_RETENTION_MS = 365 * 24 * 60 * 60 * 1000;
/** Bu kadar ziyaretçi bildirimi gelen link otomatik dondurulur. */
export const AUTO_FREEZE_REPORTS = 3;

const HOUR = 60 * 60 * 1000;
export const RATE_LIMITS = {
  createTestPerIp: { limit: 10, windowMs: HOUR },
  responsePerIp: { limit: 30, windowMs: HOUR },
  responsePerIpPerTest: { limit: 5, windowMs: HOUR },
  reportPerIp: { limit: 10, windowMs: HOUR },
  complaintPerIp: { limit: 5, windowMs: HOUR },
  eventPerIp: { limit: 300, windowMs: HOUR },
} as const;

/** Şimdilik ödeme yok; yalnızca gelecekteki yer tutucu aralık. */
export const SHADOW_REPORT_PRICE_TRY = { min: 49, max: 79 };

export const REJECT_NOTE_MESSAGE = "Bu not yayınlanamaz.";
