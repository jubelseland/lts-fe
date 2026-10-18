import {
  getBillDaysLeft,
  getPaymentPaidAt,
} from "@/lib/api/payments/payments.catalog";
import type { StudentBill, StudentPayment } from "@/lib/api/payments/payments.schemas";

export type DuePreset = "all" | "week" | "overdue";

export interface PaymentListFilter {
  duePreset: DuePreset;
  billTypeId: string;
  dateFrom: string;
  dateTo: string;
}

export const EMPTY_PAYMENT_FILTER: PaymentListFilter = {
  duePreset: "all",
  billTypeId: "all",
  dateFrom: "",
  dateTo: "",
};

export function isPaymentFilterActive(filter: PaymentListFilter) {
  return (
    filter.duePreset !== "all" ||
    filter.billTypeId !== "all" ||
    Boolean(filter.dateFrom) ||
    Boolean(filter.dateTo)
  );
}

function dateKey(iso: string | null | undefined) {
  if (!iso) return "";
  return iso.slice(0, 10);
}

function inDateRange(iso: string | null | undefined, from: string, to: string) {
  const key = dateKey(iso);
  if (!key) return !from && !to;
  if (from && key < from) return false;
  if (to && key > to) return false;
  return true;
}

function billTypeKey(bill?: StudentBill | null) {
  if (!bill) return "";
  return String(bill.bill_type?.id || bill.bill_type_id || bill.bill_type?.code || "").trim();
}

export function getBillTypeOptions(bills: StudentBill[], payments: StudentPayment[]) {
  const options = new Map<string, string>();

  for (const bill of bills) {
    const id = billTypeKey(bill);
    const name = bill.bill_type?.name?.trim();
    if (id && name) options.set(id, name);
  }

  for (const payment of payments) {
    const bill = payment.bill;
    const id = billTypeKey(bill);
    const name = bill?.bill_type?.name?.trim();
    if (id && name) options.set(id, name);
  }

  return [...options.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((left, right) => left.name.localeCompare(right.name, "id"));
}

function matchesDuePreset(bill: StudentBill, preset: DuePreset) {
  if (preset === "all") return true;
  const daysLeft = getBillDaysLeft(bill);
  if (daysLeft === null) return false;
  if (preset === "overdue") return daysLeft < 0;
  return daysLeft >= 0 && daysLeft <= 7;
}

export function filterPendingBills(bills: StudentBill[], filter: PaymentListFilter) {
  return bills.filter((bill) => {
    if (!matchesDuePreset(bill, filter.duePreset)) return false;
    if (filter.billTypeId !== "all" && billTypeKey(bill) !== filter.billTypeId) return false;
    return inDateRange(bill.due_date || bill.issued_at, filter.dateFrom, filter.dateTo);
  });
}

export function filterHistoryPayments(items: StudentPayment[], filter: PaymentListFilter) {
  return items.filter((item) => {
    if (filter.billTypeId !== "all" && billTypeKey(item.bill) !== filter.billTypeId) return false;
    return inDateRange(
      getPaymentPaidAt(item) || item.bill?.issued_at,
      filter.dateFrom,
      filter.dateTo,
    );
  });
}

export function sortBillsByDueDate(bills: StudentBill[]) {
  return [...bills].sort((left, right) => {
    const leftDays = getBillDaysLeft(left);
    const rightDays = getBillDaysLeft(right);
    if (leftDays === null && rightDays === null) return 0;
    if (leftDays === null) return 1;
    if (rightDays === null) return -1;
    return leftDays - rightDays;
  });
}
