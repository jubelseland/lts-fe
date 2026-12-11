import { isBillCancelled, isBillPaid } from "./payments.catalog";
import type { StudentBill, StudentBillDetail, StudentPaymentProof } from "./payments.schemas";

/** payment_status menggambarkan BTN VA; nilai ini berarti VA sedang berjalan. */
const VA_IN_PROGRESS = ["active", "processing", "unknown", "review_required"];

export type BillFlow =
  | { kind: "paid" }
  | { kind: "cancelled" }
  | { kind: "proof_pending"; proof: StudentPaymentProof }
  | { kind: "va_pending" }
  | { kind: "payable"; rejected: StudentPaymentProof | null };

function code(value: string | null | undefined) {
  return String(value || "").trim().toLowerCase();
}

function attemptsOf(bill: StudentBill | StudentBillDetail) {
  return "payment_attempts" in bill && Array.isArray(bill.payment_attempts)
    ? bill.payment_attempts
    : [];
}

export function isBillSettled(bill: StudentBill) {
  return code(bill.status_code) === "paid" || isBillPaid(bill);
}

export function isVaPending(bill: StudentBill | StudentBillDetail) {
  if (isBillSettled(bill) || isBillCancelled(bill)) return false;

  const attempts = attemptsOf(bill);
  const pending = attempts.filter((attempt) => code(attempt.status_code) === "pending");
  if (pending.some((attempt) => attempt.provider === "btn_snap")) return true;

  const attemptStatus = code(bill.payment_attempt_status);
  if (VA_IN_PROGRESS.includes(code(bill.payment_status))) {
    return attemptStatus !== "failed" && attemptStatus !== "paid";
  }
  return false;
}

/** Ada pembayaran (QRIS atau VA) yang masih menunggu. */
export function hasPendingPayment(bill: StudentBill | StudentBillDetail) {
  if (isBillSettled(bill) || isBillCancelled(bill)) return false;
  return code(bill.payment_attempt_status) === "pending" || isVaPending(bill);
}

/** BTN VA hanya untuk tagihan yang belum pernah dibayar; sisa cicilan hanya lewat QRIS. */
export function isVaAllowed(bill: StudentBill) {
  return ["issued", "overdue"].includes(code(bill.status_code)) && !(bill.total_paid > 0);
}

/** `proofs` berurutan dari yang terbaru. */
export function resolveBillFlow(
  bill: StudentBill | StudentBillDetail,
  proofs: StudentPaymentProof[],
): BillFlow {
  if (isBillCancelled(bill)) return { kind: "cancelled" };
  if (isBillSettled(bill)) return { kind: "paid" };

  const latest = proofs[0] ?? null;
  if (latest?.status === "pending") return { kind: "proof_pending", proof: latest };
  if (isVaPending(bill)) return { kind: "va_pending" };

  // Menunggu tetapi bukan QRIS: menurut kontrak, itu pembayaran BTN VA.
  const qrisPending = attemptsOf(bill).some(
    (attempt) => attempt.provider === "qris_platform" && code(attempt.status_code) === "pending",
  );
  if (code(bill.payment_attempt_status) === "pending" && !qrisPending) {
    return { kind: "va_pending" };
  }

  return { kind: "payable", rejected: latest?.status === "failed" ? latest : null };
}
