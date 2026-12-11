/**
 * Pesan `message` dari kode error kontrak pembayaran sudah siap tampil. `fetchApi`
 * mengganti semua pesan 5xx dengan teks umum, jadi untuk kode ini pesan asli dipakai.
 */
const DISPLAYABLE_ERROR_CODES = new Set([
  "AMOUNT_EXCEEDS_OUTSTANDING",
  "BILL_ALREADY_PAID",
  "BILL_AMOUNT_NOT_WHOLE_RUPIAH",
  "BILL_NOT_PAYABLE",
  "PAYMENT_ALREADY_SUBMITTED",
  "PAYMENT_FEE_UNAVAILABLE",
  "PAYMENT_NOT_AVAILABLE",
  "PROOF_STORAGE_FAILED",
  "QRIS_NOT_AVAILABLE",
]);

type PaymentApiError = {
  message?: string;
  status?: number;
  data?: { error_code?: string; message?: string } | null;
  errors?: Record<string, string[] | string> | null;
};

export function getPaymentErrorCode(error: unknown) {
  return (error as PaymentApiError | null)?.data?.error_code ?? "";
}

export function getPaymentErrorStatus(error: unknown) {
  return (error as PaymentApiError | null)?.status ?? 0;
}

export function getPaymentErrorMessage(error: unknown, fallback: string) {
  const apiError = error as PaymentApiError | null;
  const serverMessage = apiError?.data?.message?.trim();
  if (serverMessage && DISPLAYABLE_ERROR_CODES.has(getPaymentErrorCode(error))) {
    return serverMessage;
  }
  // Error tanpa status berasal dari validasi respons di FE, bukan teks untuk pengguna.
  if (apiError?.status === undefined) return fallback;
  return apiError.message?.trim() || fallback;
}

export function getPaymentFieldErrors(error: unknown): Record<string, string> {
  if (getPaymentErrorCode(error) !== "VALIDATION_ERROR") return {};
  const errors = (error as PaymentApiError).errors ?? {};
  return Object.fromEntries(
    Object.entries(errors).map(([field, value]) => [
      field,
      Array.isArray(value) ? value.join(" ") : String(value),
    ]),
  );
}
