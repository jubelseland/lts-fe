import { isBillCancelled, isBillPaid } from "./payments.catalog";
import { getPendingPaymentKind } from "./payments.pending";
import type { StudentBill, StudentBillDetail, StudentPaymentProof } from "./payments.schemas";

export type BillFlow =
  | { kind: "paid" }
  | { kind: "cancelled" }
  | { kind: "proof_pending"; proof: StudentPaymentProof }
  | { kind: "va_pending" }
  /** Ada pembayaran yang menunggu, tetapi bukan bukti QRIS di daftar bukti dan bukan VA. */
  | { kind: "review_pending" }
  | { kind: "payable"; rejected: StudentPaymentProof | null };

function code(value: string | null | undefined) {
  return String(value || "").trim().toLowerCase();
}

export function isBillSettled(bill: StudentBill) {
  return code(bill.status_code) === "paid" || isBillPaid(bill);
}

function pendingKindOf(bill: StudentBill | StudentBillDetail) {
  if (isBillSettled(bill) || isBillCancelled(bill)) return null;
  return getPendingPaymentKind(bill);
}

/** Hanya attempt BTN yang masih pending; status BTN lama tidak dihitung. */
export function isVaPending(bill: StudentBill | StudentBillDetail) {
  return pendingKindOf(bill) === "va";
}

/** Ada pembayaran (QRIS, VA, atau lainnya) yang masih menunggu. */
export function hasPendingPayment(bill: StudentBill | StudentBillDetail) {
  return pendingKindOf(bill) !== null;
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

  const pending = pendingKindOf(bill);
  if (pending === "va") return { kind: "va_pending" };
  // Backend menolak pembayaran baru selama masih ada attempt pending.
  if (pending) return { kind: "review_pending" };

  return { kind: "payable", rejected: latest?.status === "failed" ? latest : null };
}
