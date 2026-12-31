import assert from "node:assert/strict";
import { test } from "node:test";
import { getPendingPaymentKind } from "./payments.pending.ts";

const attempt = (provider, status_code) => ({ provider, status_code });

test("no pending attempt means nothing is waiting", () => {
  assert.equal(getPendingPaymentKind({ payment_attempts: [] }), null);
  assert.equal(
    getPendingPaymentKind({
      payment_attempt_status: "failed",
      payment_attempts: [attempt("qris_platform", "failed")],
    }),
    null,
  );
});

test("a pending QRIS proof is QRIS", () => {
  assert.equal(
    getPendingPaymentKind({
      payment_attempt_status: "pending",
      payment_attempts: [attempt("qris_platform", "pending")],
    }),
    "qris",
  );
});

test("a pending BTN attempt is a virtual account", () => {
  assert.equal(
    getPendingPaymentKind({
      payment_attempt_status: "pending",
      payment_attempts: [attempt("btn_snap", "pending")],
    }),
    "va",
  );
});

test("a stale BTN status alone is not a virtual account", () => {
  // payment_status "processing" dari operasi BTN lama, QRIS sudah ditolak.
  assert.equal(
    getPendingPaymentKind({
      payment_status: "processing",
      payment_attempt_status: "failed",
      payment_attempts: [attempt("qris_platform", "failed"), attempt("btn_snap", "expired")],
    }),
    null,
  );
});

test("another pending provider is waiting but not a virtual account", () => {
  assert.equal(
    getPendingPaymentKind({
      payment_attempt_status: "pending",
      payment_attempts: [attempt("offline", "pending")],
    }),
    "other",
  );
});

test("QRIS wins over an older pending BTN attempt", () => {
  assert.equal(
    getPendingPaymentKind({
      payment_attempts: [attempt("qris_platform", "pending"), attempt("btn_snap", "pending")],
    }),
    "qris",
  );
});

test("list bills without attempts only know that something is waiting", () => {
  assert.equal(getPendingPaymentKind({ payment_attempt_status: "pending" }), "other");
  // Nomor VA lama tidak membuktikan yang menunggu adalah VA.
  assert.equal(
    getPendingPaymentKind({
      payment_attempt_status: "pending",
      virtual_account: { number: "9888801234567890" },
    }),
    "other",
  );
  assert.equal(getPendingPaymentKind({ payment_attempt_status: "paid" }), null);
});

test("status codes are compared case-insensitively", () => {
  assert.equal(
    getPendingPaymentKind({ payment_attempts: [attempt("qris_platform", " PENDING ")] }),
    "qris",
  );
});
