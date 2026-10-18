import { formatMerchPrice } from "@/lib/api/marketplace/marketplace.catalog";
import type { LanguageCode } from "@/lib/i18n/dictionaries";

export function formatPrice(amount: number, lang: LanguageCode) {
  return formatMerchPrice(amount, lang);
}
