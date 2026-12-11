/** Nomor lokal Indonesia (08xx) atau internasional -> format wa.me (62xx). */
export function toWhatsAppNumber(value: string) {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

/** 081234567890 -> 0812-3456-7890 (tanpa mengubah nomor yang tidak standar). */
export function formatPhoneDisplay(value: string) {
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (/^0\d{9,12}$/.test(digits) && trimmed === digits) {
    return digits.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3");
  }
  return trimmed;
}
