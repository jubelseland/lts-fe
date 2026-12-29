/**
 * Aturan lupa kata sandi dengan kode email, mengikuti API `/auth/forgot-password` dan `/auth/reset-password`.
 * Sengaja tanpa import agar bisa diuji langsung dengan `npm run test:auth`.
 */

export const PASSWORD_RESET_CODE_LENGTH = 6;

/** Sama dengan aturan `min:8` di backend. */
export const PASSWORD_MIN_LENGTH = 8;

/** Jeda kirim ulang kode di backend. */
export const RESEND_COOLDOWN_SECONDS = 60;

export interface PasswordResetDraft {
  otp: string;
  password: string;
  passwordConfirmation: string;
}

/** Menyisakan angka saja, maksimal 6 digit, termasuk saat kode ditempel dari email ("123 456"). */
export function sanitizeResetCode(value: string): string {
  return value.replace(/\D/g, "").slice(0, PASSWORD_RESET_CODE_LENGTH);
}

export function isCompleteResetCode(value: string): boolean {
  return new RegExp(`^\\d{${PASSWORD_RESET_CODE_LENGTH}}$`).test(value);
}

/** Pesan pertama yang menghalangi pengiriman, atau null kalau isian siap dikirim. */
export function passwordResetProblem(draft: PasswordResetDraft): string | null {
  if (!isCompleteResetCode(draft.otp)) {
    return `Masukkan ${PASSWORD_RESET_CODE_LENGTH} angka kode verifikasi dari email.`;
  }
  if (draft.password.length < PASSWORD_MIN_LENGTH) {
    return `Kata sandi minimal ${PASSWORD_MIN_LENGTH} karakter.`;
  }
  if (draft.password !== draft.passwordConfirmation) {
    return "Konfirmasi kata sandi tidak cocok.";
  }
  return null;
}

interface ThrottledCodeError {
  status?: unknown;
  data?: { error_code?: unknown; message?: unknown } | null;
  errors?: { retry_after_seconds?: unknown } | null;
}

/**
 * Sisa detik sebelum kode baru boleh diminta, dibaca dari respons 429 `RATE_LIMITED`
 * (`errors.retry_after_seconds`). Null untuk error lain.
 */
export function codeRetryAfterSeconds(error: unknown): number | null {
  if (!error || typeof error !== "object") return null;
  const { status, errors } = error as ThrottledCodeError;
  if (status !== 429) return null;
  const seconds = errors?.retry_after_seconds;
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds <= 0) {
    return null;
  }
  return Math.ceil(seconds);
}

/**
 * Pesan dari backend saat permintaan kode dibatasi ("Tunggu 42 detik ...", "Coba lagi dalam 12 menit."),
 * karena pesan umum 429 di klien API tidak menyebut menit.
 */
export function codeThrottleMessage(error: unknown): string | null {
  if (codeRetryAfterSeconds(error) === null) return null;
  const message = (error as ThrottledCodeError).data?.message;
  return typeof message === "string" && message.trim() ? message : null;
}

/** Sisa detik bulat ke atas dari batas waktu (ms); 0 kalau sudah lewat atau belum ada. */
export function secondsUntil(deadline: number | null, now: number): number {
  if (deadline === null) return 0;
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

/** Hitung mundur kirim ulang sebagai m:ss, mis. 42 → "0:42", 720 → "12:00". */
export function formatCountdown(seconds: number): string {
  const whole = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = String(whole % 60).padStart(2, "0");
  return `${minutes}:${rest}`;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmailAddress(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

/** Email dari kolom login dipakai ulang di form lupa kata sandi; username dan NISN tidak. */
export function emailFromLoginIdentifier(identifier: string): string {
  const trimmed = identifier.trim();
  return isEmailAddress(trimmed) ? trimmed : "";
}

/** Syarat kata sandi baru yang ditampilkan sebagai daftar centang saat mengetik. */
export function passwordRules(password: string, passwordConfirmation: string) {
  return {
    longEnough: password.length >= PASSWORD_MIN_LENGTH,
    matches: passwordConfirmation.length > 0 && password === passwordConfirmation,
  };
}

/** Langkah lupa kata sandi: email, kode dari email, lalu kata sandi baru. */
export type PasswordResetStep = "email" | "code" | "password";

interface FieldErrors {
  status?: unknown;
  errors?: Record<string, unknown> | null;
}

/** Pesan pertama untuk satu kolom dari respons 422 Laravel (`errors.password[0]`), atau null. */
export function fieldErrorMessage(error: unknown, field: string): string | null {
  if (!error || typeof error !== "object") return null;
  const value = (error as FieldErrors).errors?.[field];
  const first = Array.isArray(value) ? value[0] : value;
  return typeof first === "string" && first.trim() ? first : null;
}

/**
 * Langkah yang perlu diperbaiki setelah `/auth/reset-password` menolak isian.
 * 422 tanpa kolom (kode salah, kedaluwarsa, atau sudah dipakai) dan 422 `otp` kembali ke langkah kode.
 * Null untuk error yang bukan isian: jaringan, server, atau batas percobaan.
 */
export function resetFailureStep(error: unknown): PasswordResetStep | null {
  if (!error || typeof error !== "object") return null;
  const { status, errors } = error as FieldErrors;
  if (status !== 422) return null;
  const fields = errors && typeof errors === "object" ? Object.keys(errors) : [];
  if (fields.includes("password")) return "password";
  if (fields.includes("email")) return "email";
  return "code";
}
