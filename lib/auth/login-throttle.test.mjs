import { test } from "node:test";
import assert from "node:assert/strict";
import {
  LOGIN_THROTTLE_FALLBACK_SECONDS,
  activeLoginLock,
  isLoginThrottled,
  loginRetryAfterSeconds,
} from "./login-throttle.ts";

const throttled = (extra = {}) => ({
  status: 429,
  message: "Terlalu banyak percobaan masuk. Harap tunggu beberapa saat sebelum mencoba kembali.",
  ...extra,
});

test("recognises a throttled login by status or wording", () => {
  assert.equal(isLoginThrottled(throttled()), true);
  assert.equal(isLoginThrottled(new Error("Too Many Attempts.")), true);
  assert.equal(isLoginThrottled({ status: 401, message: "Kata sandi salah." }), false);
  assert.equal(isLoginThrottled(new Error("offline")), false);
  assert.equal(isLoginThrottled(null), false);
});

test("prefers the backend wait time, then the Retry-After header", () => {
  assert.equal(loginRetryAfterSeconds(throttled({ errors: { retry_after_seconds: 42 }, retryAfterSeconds: 10 })), 42);
  assert.equal(loginRetryAfterSeconds(throttled({ errors: { retry_after_seconds: 41.2 } })), 42);
  assert.equal(loginRetryAfterSeconds(throttled({ retryAfterSeconds: 17 })), 17);
  assert.equal(loginRetryAfterSeconds(throttled({ retryAfterSeconds: "17" })), 17);
});

test("reads the seconds from the message when nothing else says", () => {
  assert.equal(
    loginRetryAfterSeconds(throttled({ message: "Terlalu banyak percobaan masuk. Harap tunggu 33 detik sebelum mencoba kembali." })),
    33,
  );
});

test("falls back to the backend window when the response gives no time", () => {
  assert.equal(loginRetryAfterSeconds(throttled()), LOGIN_THROTTLE_FALLBACK_SECONDS);
  assert.equal(loginRetryAfterSeconds(throttled({ errors: { retry_after_seconds: 0 } })), LOGIN_THROTTLE_FALLBACK_SECONDS);
  assert.equal(loginRetryAfterSeconds({ status: 401, errors: { retry_after_seconds: 42 } }), null);
});

test("keeps only a stored lock that has not passed yet", () => {
  assert.equal(activeLoginLock("5000", 1000), 5000);
  assert.equal(activeLoginLock("1000", 1000), null);
  assert.equal(activeLoginLock("abc", 1000), null);
  assert.equal(activeLoginLock(null, 1000), null);
});
