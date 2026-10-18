"use client";

import { AlertTriangle, Trophy, Wallet } from "lucide-react";
import {
  formatIdr,
  formatPaymentDateShort,
  getBillDaysLeft,
  getBillIconKind,
  getBillPayAmount,
  getBillTitle,
} from "@/lib/api/payments/payments.catalog";
import type { StudentBill } from "@/lib/api/payments/payments.schemas";
import { useTranslation } from "@/store/i18n-store";

const BILL_ICONS = {
  urgent: AlertTriangle,
  event: Trophy,
  spp: Wallet,
} as const;

interface PendingBillCardProps {
  bill: StudentBill;
  onPay: (bill: StudentBill) => void;
}

export function PendingBillCard({ bill, onPay }: PendingBillCardProps) {
  const { t, lang } = useTranslation();
  const Icon = BILL_ICONS[getBillIconKind(bill)];
  const dueDate = formatPaymentDateShort(bill.due_date, lang);
  const daysLeft = getBillDaysLeft(bill);

  const countdown =
    daysLeft === null
      ? null
      : daysLeft < 0
        ? { label: t("student_spp_overdue"), tone: "text-rose-500" }
        : daysLeft === 0
          ? { label: t("student_spp_due_today"), tone: "text-amber-600" }
          : {
              label: t("student_spp_days_left").replace("{count}", String(daysLeft)),
              tone: daysLeft <= 3 ? "text-amber-600" : "text-slate-400",
            };

  return (
    <button
      type="button"
      onClick={() => onPay(bill)}
      className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition-colors hover:bg-slate-50"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
        <Icon className="h-4 w-4" aria-hidden />
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-slate-900">
          {getBillTitle(bill, lang)}
        </span>
        <span className="mt-px block truncate text-[11px] text-slate-400">
          {t("student_spp_due_label")} {dueDate || "-"}
          {countdown ? (
            <>
              {" · "}
              <span className={countdown.tone}>{countdown.label}</span>
            </>
          ) : null}
        </span>
      </span>

      <span className="shrink-0 text-sm font-bold tabular-nums text-slate-900">
        {formatIdr(getBillPayAmount(bill))}
      </span>
    </button>
  );
}
