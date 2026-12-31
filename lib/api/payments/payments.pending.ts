/** Jenis pembayaran yang sedang ditunggu pada sebuah tagihan. */
export type PendingPaymentKind = "qris" | "va" | "other";

type PendingAttempt = {
  provider?: string | null;
  status_code?: string | null;
};

export type PendingBillState = {
  payment_attempt_status?: string | null;
  payment_attempts?: PendingAttempt[] | null;
};

const QRIS_PROVIDER = "qris_platform";
const VA_PROVIDER = "btn_snap";

function code(value: string | null | undefined) {
  return String(value || "").trim().toLowerCase();
}

/**
 * Baca jenis pembayaran yang menunggu dari attempt yang masih `pending`.
 *
 * `payment_status` sengaja tidak dipakai: nilainya dihitung dari operasi BTN dan
 * bisa tertinggal dari percobaan VA lama, padahal siswa membayar lewat QRIS.
 * VA yang benar-benar berjalan selalu punya attempt `btn_snap` yang pending.
 */
export function getPendingPaymentKind(bill: PendingBillState): PendingPaymentKind | null {
  const attempts = Array.isArray(bill.payment_attempts) ? bill.payment_attempts : [];
  const pending = attempts.filter((attempt) => code(attempt.status_code) === "pending");

  if (pending.some((attempt) => attempt.provider === QRIS_PROVIDER)) return "qris";
  if (pending.some((attempt) => attempt.provider === VA_PROVIDER)) return "va";
  if (pending.length > 0) return "other";

  // Daftar tagihan tidak memuat attempt, hanya status attempt terbaru. Itu cukup
  // untuk tahu ada yang menunggu, tetapi tidak untuk tahu jenisnya.
  return code(bill.payment_attempt_status) === "pending" ? "other" : null;
}
