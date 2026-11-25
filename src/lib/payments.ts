import { SHADOW_REPORT_PRICE_TRY } from "./config";

/**
 * ÖDEME STUB'I — gerçek ödeme YOK.
 * Gelecekteki 49–79 TL "Gölge Analiz Raporu" için yer tutucu. Sağlayıcı (Iyzico veya Stripe/Lemon Squeezy)
 * Fatih'in onayı ve üye işyeri başvurusundan sonra eklenecek. "Kim yazdı?" bilgisi ASLA satılmaz.
 */
export function shadowReportStatus() {
  return {
    available: false,
    product: "shadow_report",
    priceRangeTry: SHADOW_REPORT_PRICE_TRY,
    message: `Gölge Analiz Raporu yakında (${SHADOW_REPORT_PRICE_TRY.min}–${SHADOW_REPORT_PRICE_TRY.max} TL). Şu an ödeme alınmıyor.`,
  };
}
