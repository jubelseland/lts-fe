/**
 * Batas percobaan masuk: backend menolak `/auth/login` dengan 429 setelah 5 percobaan per menit per IP.
 * Sengaja tanpa import agar bisa diuji langsung dengan `npm run test:auth`.
 */

/** Jendela `Limit::perMinute(5)` di backend; dipakai kalau respons tidak menyebut sisa waktunya. */
export const LOGIN_THROTTLE_FALLBACK_SECONDS = 60;

/** Kunci localStorage untuk batas waktu, agar hitung mundur tetap ada setelah halaman dimuat ulang. */
export const LOGIN_LOCK_STORAGE_KEY = "lts-login-locked-until";

interface ThrottledLoginError {
  status?: unknown;
  message?: unknown;
  retryAfterSeconds?: unknown;
  errors?: { retry_after_seconds?: unknown } | null;
}

function positiveSeconds(value: unknown): number | null {
  const seconds = typeof value === "string" && value.trim() ? Number(value) : value;
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) {
    return null;
  }
  return Math.ceil(seconds);
}

export function isLoginThrottled(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const { status, message } = error as ThrottledLoginError;
  if (status === 429) return true;
  return (
    typeof message === "string" &&
    /too many (attempts|requests)|throttle|terlalu banyak percobaan/i.test(message)
  );
}

/**
 * Sisa detik sebelum boleh mencoba masuk lagi. Urutan sumber: `errors.retry_after_seconds` dari backend,
 * header `Retry-After`, angka detik di pesan, lalu jendela batas backend. Null kalau error bukan 429.
 */
export function loginRetryAfterSeconds(error: unknown): number | null {
  if (!isLoginThrottled(error)) return null;
  const { errors, retryAfterSeconds, message } = error as ThrottledLoginError;
  const fromMessage =
    typeof message === "string"
      ? message.match(/(\d+)\s*(?:seconds?|detik)/i)?.[1]
      : undefined;
  return (
    positiveSeconds(errors?.retry_after_seconds) ??
    positiveSeconds(retryAfterSeconds) ??
    positiveSeconds(fromMessage) ??
    LOGIN_THROTTLE_FALLBACK_SECONDS
  );
}

/** Batas waktu tersimpan yang masih berlaku, atau null kalau kosong, rusak, atau sudah lewat. */
export function activeLoginLock(stored: string | null, now: number): number | null {
  if (!stored) return null;
  const deadline = Number(stored);
  if (!Number.isFinite(deadline) || deadline <= now) return null;
  return deadline;
}
