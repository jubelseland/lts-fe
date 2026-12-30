/** Amounts of a finance bill; lts-be fills discount_amount from the student's active scholarship. */
export type BillAmounts = {
  original_amount?: number | string | null;
  discount_amount?: number | string | null;
};

export type BillScholarship = {
  /** Price before the scholarship. */
  originalAmount: number;
  /** Part of the price the scholarship covers, never more than the price. */
  discountAmount: number;
  /** Nothing is left to pay. */
  fullyCovered: boolean;
};

function toAmount(value: unknown): number {
  const amount = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

/** Breakdown of a bill reduced by a scholarship, or null when nothing was taken off. */
export function getBillScholarship(bill: BillAmounts): BillScholarship | null {
  const originalAmount = toAmount(bill.original_amount);
  const discountAmount = Math.min(toAmount(bill.discount_amount), originalAmount);
  if (originalAmount <= 0 || discountAmount <= 0) return null;

  return {
    originalAmount,
    discountAmount,
    fullyCovered: discountAmount >= originalAmount,
  };
}
