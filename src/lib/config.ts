/** Ürün sabitleri. Değerler TEKNIK_PLAN.md ile uyumludur; Fatih'in onayına bağlı olanlar README'de listelenir. */
export const QUESTION_COUNT = 8;
export const NOTE_MAX_LENGTH = 140;
export const UNLOCK_MIN_RESPONSES = 2;
/** Kaynak MVP özeti: 30 gün otomatik silme (karar bekliyor: 24–72 saat alternatifi). */
export const RETENTION_DAYS = 30;
export const RETENTION_MS = RETENTION_DAYS * 24 * 60 * 60 * 1000;
/** 5651 şikayet kayıtları ayrı tutulur (karar bekliyor). */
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

export const SHADOW_REPORT_PRICE_TRY = { min: 49, max: 79 };
