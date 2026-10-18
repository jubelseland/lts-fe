"use client";

import type { StudentPayment } from "@/lib/api/payments/payments.schemas";
import { useTranslation } from "@/store/i18n-store";
import { HistoryPaymentCard } from "./history-payment-card";
import { PaymentListSkeleton } from "./payment-list-skeleton";

interface HistoryPaymentsPanelProps {
  isLoading: boolean;
  items: StudentPayment[];
  isFiltered?: boolean;
  onOpenReceipt: (payment: StudentPayment) => void;
}

export function HistoryPaymentsPanel({
  isLoading,
  items,
  isFiltered = false,
  onOpenReceipt,
}: HistoryPaymentsPanelProps) {
  const { t } = useTranslation();

  if (isLoading) {
    return <PaymentListSkeleton />;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1 text-[13px] font-medium text-slate-500">
        <span>{t("student_spp_history_title")}</span>
        <span className="text-slate-400">
          {t("student_spp_history_total").replace("{count}", items.length.toString())}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="rounded-[22px] bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-700">
            {isFiltered ? t("student_spp_filter_empty_title") : t("student_spp_history_empty_title")}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {isFiltered ? t("student_spp_filter_empty_desc") : t("student_spp_history_empty_desc")}
          </p>
        </div>
      ) : (
        <div className="rounded-[22px] bg-white p-1">
          {items.map((item) => (
            <HistoryPaymentCard
              key={item.id}
              payment={item}
              onOpenReceipt={onOpenReceipt}
            />
          ))}
        </div>
      )}
    </div>
  );
}
