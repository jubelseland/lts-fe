"use client";

import { CheckCircle2, CircleX } from "lucide-react";
import {
  formatIdr,
  formatPaymentDateShort,
  getPaymentAmount,
  getPaymentBillId,
  getPaymentChannelLabel,
  getPaymentPaidAt,
  getPaymentTitle,
  isPaymentCancelled,
} from "@/lib/api/payments/payments.catalog";
import type { StudentPayment } from "@/lib/api/payments/payments.schemas";
import { useTranslation } from "@/store/i18n-store";

interface HistoryPaymentCardProps {
  payment: StudentPayment;
  onOpenReceipt?: (payment: StudentPayment) => void;
}

export function HistoryPaymentCard({ payment, onOpenReceipt }: HistoryPaymentCardProps) {
  const { t, lang } = useTranslation();
  const cancelled = isPaymentCancelled(payment);
  const canOpenNota = !cancelled && Boolean(getPaymentBillId(payment));
  const paidAt = formatPaymentDateShort(getPaymentPaidAt(payment), lang);
  const channel = getPaymentChannelLabel(
    payment.channel || payment.method || payment.payment_method?.code,
    lang,
  );

  return (
    <button
      type="button"
      onClick={() => canOpenNota && onOpenReceipt?.(payment)}
      disabled={!canOpenNota}
      className="flex w-full cursor-pointer items-center gap-3 rounded-2xl px-2.5 py-2 text-left transition-colors hover:bg-slate-50 disabled:cursor-default disabled:hover:bg-transparent"
    >
      <span
        className={`flex size-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 ${
          cancelled ? "text-rose-600" : "text-emerald-600"
        }`}
      >
        {cancelled ? (
          <CircleX className="h-4 w-4" aria-hidden />
        ) : (
          <CheckCircle2 className="h-4 w-4" aria-hidden />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-slate-900">
          {getPaymentTitle(payment, lang)}
        </span>
        <span className="mt-px block truncate text-[11px] text-slate-400">
          {paidAt || "-"}
          {channel ? ` · ${channel}` : ""}
          {" · "}
          <span className={cancelled ? "text-rose-700" : "text-emerald-600"}>
            {cancelled ? t("student_spp_cancelled") : t("student_spp_paid")}
          </span>
        </span>
      </span>

      <span className="shrink-0 text-sm font-bold tabular-nums text-slate-900">
        {formatIdr(getPaymentAmount(payment))}
      </span>
    </button>
  );
}
