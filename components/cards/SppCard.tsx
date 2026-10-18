"use client";

import { AlertTriangle, CheckCircle2, ChevronRight, Trophy, Wallet } from "lucide-react";
import {
  formatIdr,
  formatPaymentDate,
  getBillIconKind,
  getBillIconTone,
  getBillPayAmount,
  getBillTitle,
  getPaymentAmount,
  getPaymentChannelLabel,
  getPaymentPaidAt,
  getPaymentTitle,
} from "@/lib/api/payments/payments.catalog";
import type { StudentBill, StudentPayment } from "@/lib/api/payments/payments.schemas";
import { useTranslation } from "@/store/i18n-store";

interface SppCardProps {
  variant: "pending" | "history";
  bill?: StudentBill;
  historyBill?: StudentPayment;
  onPay?: (bill: StudentBill) => void;
}

function PendingBillIcon({ bill }: { bill: StudentBill }) {
  const kind = getBillIconKind(bill);
  const className = "h-6 w-6";

  if (kind === "urgent") return <AlertTriangle className={className} aria-hidden />;
  if (kind === "event") return <Trophy className={className} aria-hidden />;
  return <Wallet className={className} aria-hidden />;
}

export function SppCard({ variant, bill, historyBill, onPay }: SppCardProps) {
  const { t, lang } = useTranslation();

  if (variant === "pending" && bill) {
    return (
      <div className="group flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)] transition-all hover:border-slate-200 sm:p-5">
        <div className="flex flex-1 items-center space-x-3.5 pr-3">
          <div
            className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl border shadow-xs ${getBillIconTone(bill)}`}
          >
            <PendingBillIcon bill={bill} />
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="text-sm font-bold text-slate-800 transition-colors group-hover:text-sky-600">
              {getBillTitle(bill, lang)}
            </span>
            <span className="mt-0.5 text-[11px] font-normal text-slate-400">
              {t("student_spp_due_prefix")}{" "}
              <span className="font-medium text-rose-500">
                {formatPaymentDate(bill.due_date, lang) || "-"}
              </span>
            </span>
            <span className="mt-1 block text-sm font-bold text-slate-900 sm:text-base">
              {formatIdr(getBillPayAmount(bill))}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onPay?.(bill)}
          className="flex flex-shrink-0 cursor-pointer items-center space-x-1 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-sky-600 active:scale-95 sm:text-sm"
        >
          <span>{t("student_spp_pay")}</span>
          <ChevronRight className="h-3.5 w-3.5 opacity-70" />
        </button>
      </div>
    );
  }

  if (variant === "history" && historyBill) {
    return (
      <div className="group flex items-center justify-between rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)] transition-all sm:p-5">
        <div className="flex flex-1 items-center space-x-3.5 pr-3">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl border border-emerald-100 bg-emerald-50 text-emerald-600 shadow-xs">
            <CheckCircle2 className="h-6 w-6 text-emerald-500" aria-hidden />
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="text-sm font-bold text-slate-800">
              {getPaymentTitle(historyBill, lang)}
            </span>
            <span className="mt-0.5 text-[11px] font-normal text-slate-400">
              {t("student_spp_paid_on")}{" "}
              <span className="font-medium text-slate-600">
                {formatPaymentDate(getPaymentPaidAt(historyBill), lang) || "-"}
              </span>{" "}
              •{" "}
              <span className="font-medium text-emerald-600">
                {getPaymentChannelLabel(historyBill.channel || historyBill.method, lang)}
              </span>
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end">
          <span className="text-sm font-bold text-slate-900">
            {formatIdr(getPaymentAmount(historyBill))}
          </span>
          <span className="mt-1 rounded-full border border-emerald-100 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
            {t("student_spp_paid")}
          </span>
        </div>
      </div>
    );
  }

  return null;
}
