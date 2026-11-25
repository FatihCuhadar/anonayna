import { PRODUCT_NAME, SHADOW_REPORT_PRICE_TRY } from "./config";

/**
 * ÖDEME STUB'I — gerçek ödeme YOK (karar: şimdilik sıfır masraf, ödeme yok).
 * "Kim yazdı?" bilgisi ASLA satılmaz.
 */
export function shadowReportStatus() {
  return {
    available: false,
    product: "shadow_report",
    priceRangeTry: SHADOW_REPORT_PRICE_TRY,
    message: `${PRODUCT_NAME} şimdilik tamamen ücretsiz. Ücretli rapor veya ödeme alınmıyor.`,
  };
}
