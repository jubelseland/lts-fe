import { test } from "node:test";
import assert from "node:assert/strict";
import {
  codeRetryAfterSeconds,
  codeThrottleMessage,
  emailFromLoginIdentifier,
  formatCountdown,
  isCompleteResetCode,
  passwordResetProblem,
  sanitizeResetCode,
  secondsUntil,
} from "./password-reset.ts";

const throttled = (seconds, message = "Tunggu 42 detik sebelum meminta kode baru.") => ({
  status: 429,
  data: { success: false, message, error_code: "RATE_LIMITED", errors: { retry_after_seconds: seconds } },
  errors: { retry_after_seconds: seconds },
});

test("keeps only the six digits of a pasted code", () => {
  assert.equal(sanitizeResetCode("123 456"), "123456");
  assert.equal(sanitizeResetCode(" 12-34-56 "), "123456");
  assert.equal(sanitizeResetCode("1234567"), "123456");
  assert.equal(sanitizeResetCode("abc"), "");
});

test("accepts only a full six digit code", () => {
  assert.equal(isCompleteResetCode("123456"), true);
  assert.equal(isCompleteResetCode("12345"), false);
  assert.equal(isCompleteResetCode("12345a"), false);
});

test("checks the code, length and confirmation before sending", () => {
  const ready = { otp: "123456", password: "rahasia123", passwordConfirmation: "rahasia123" };

  assert.equal(passwordResetProblem(ready), null);
  assert.match(passwordResetProblem({ ...ready, otp: "123" }), /6 angka/);
  assert.match(passwordResetProblem({ ...ready, password: "pendek1", passwordConfirmation: "pendek1" }), /minimal 8/);
  assert.match(passwordResetProblem({ ...ready, passwordConfirmation: "rahasia124" }), /tidak cocok/);
});

test("reads the wait time only from a throttled code request", () => {
  assert.equal(codeRetryAfterSeconds(throttled(42)), 42);
  assert.equal(codeRetryAfterSeconds(throttled(41.2)), 42);
  assert.equal(codeRetryAfterSeconds({ status: 429, errors: null }), null);
  assert.equal(codeRetryAfterSeconds({ status: 422, errors: { retry_after_seconds: 42 } }), null);
  assert.equal(codeRetryAfterSeconds(throttled(0)), null);
  assert.equal(codeRetryAfterSeconds(new Error("offline")), null);
  assert.equal(codeRetryAfterSeconds(null), null);
});

test("keeps the backend wording for throttled code requests", () => {
  assert.equal(
    codeThrottleMessage(throttled(720, "Terlalu banyak permintaan kode untuk email ini. Coba lagi dalam 12 menit.")),
    "Terlalu banyak permintaan kode untuk email ini. Coba lagi dalam 12 menit.",
  );
  assert.equal(codeThrottleMessage({ status: 429, errors: null, data: { message: "Too Many Attempts." } }), null);
  assert.equal(codeThrottleMessage(throttled(42, "")), null);
});

test("counts the resend wait down to zero", () => {
  assert.equal(secondsUntil(null, 1_000), 0);
  assert.equal(secondsUntil(61_000, 1_000), 60);
  assert.equal(secondsUntil(1_500, 1_000), 1);
  assert.equal(secondsUntil(1_000, 5_000), 0);
});

test("shows the resend wait as minutes and seconds", () => {
  assert.equal(formatCountdown(42), "0:42");
  assert.equal(formatCountdown(60), "1:00");
  assert.equal(formatCountdown(720), "12:00");
  assert.equal(formatCountdown(0), "0:00");
});

test("reuses only an email typed in the login field", () => {
  assert.equal(emailFromLoginIdentifier("  wali@example.test "), "wali@example.test");
  assert.equal(emailFromLoginIdentifier("0012345678"), "");
  assert.equal(emailFromLoginIdentifier("budi.santoso"), "");
});
