"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import type { StudentBill } from "@/lib/api/payments/payments.schemas";
import { useTranslation } from "@/store/i18n-store";
import { BillsSummaryCard } from "./bills-summary-card";
import { PaymentListSkeleton } from "./payment-list-skeleton";
import { PendingBillCard } from "./pending-bill-card";

interface PendingBillsPanelProps {
  isLoading: boolean;
  isError: boolean;
  totalDue: number;
  activeCount: number;
  bills: StudentBill[];
  isFiltered?: boolean;
  playKey?: string;
  onPay: (bill: StudentBill) => void;
  onRetry: () => void;
}

export function PendingBillsPanel({
  isLoading,
  isError,
  totalDue,
  activeCount,
  bills,
  isFiltered = false,
  playKey,
  onPay,
  onRetry,
}: PendingBillsPanelProps) {
  const { t } = useTranslation();

  if (isLoading) {
    return (
      <>
        <p className="sr-only">{t("student_spp_loading")}</p>
        <PaymentListSkeleton />
      </>
    );
  }

  if (isError) {
    return (
      <div className="rounded-[22px] bg-white p-8 text-center">
        <AlertCircle className="mx-auto mb-3 h-10 w-10 text-rose-300" />
        <p className="text-sm font-semibold text-slate-700">{t("student_spp_load_error")}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t("student_spp_retry")}
        </button>
      </div>
    );
  }

  return (
    <>
      <BillsSummaryCard totalDue={totalDue} activeCount={activeCount} playKey={playKey} />

      <div className="space-y-3">
        <div className="flex items-center justify-between px-1 text-[13px] font-medium text-slate-500">
          <span>{t("student_spp_list_detail_title")}</span>
          <span className="text-slate-400">{t("student_spp_this_month")}</span>
        </div>

        {bills.length === 0 ? (
          <div className="rounded-[22px] bg-white p-8 text-center">
            <p className="text-sm font-semibold text-slate-700">
              {isFiltered ? t("student_spp_filter_empty_title") : t("student_spp_empty_title")}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {isFiltered ? t("student_spp_filter_empty_desc") : t("student_spp_empty_desc")}
            </p>
          </div>
        ) : (
          <div className="rounded-[22px] bg-white p-1">
            {bills.map((bill) => (
              <PendingBillCard key={bill.id} bill={bill} onPay={onPay} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
