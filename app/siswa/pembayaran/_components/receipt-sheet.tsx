"use client";

import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useSsbProfile } from "@/lib/api/home/use-home";
import {
  formatIdr,
  formatPaymentDate,
  formatPaymentDateTime,
  getAttemptMethodCode,
  getBillTitle,
  getPaymentAmount,
  getPaymentChannelLabel,
  getPaymentPaidAt,
  getReceiptDownloadUrl,
  isAttemptPaid,
  triggerBlobDownload,
} from "@/lib/api/payments/payments.catalog";
import { getBillScholarship } from "@/lib/api/payments/payments.scholarship";
import {
  useDownloadBillReceipt,
  useStudentBill,
  useStudentBillPayments,
  useStudentBillReceipt,
  useStudentPaymentMethods,
  useStudentPaymentProofs,
} from "@/lib/api/payments/use-payments";
import { useTranslation } from "@/store/i18n-store";
import { useCountUp } from "../_utils/use-count-up";

interface ReceiptSheetProps {
  billId: string | null;
  open: boolean;
  onClose: () => void;
}

export function ReceiptSheet({ billId, open, onClose }: ReceiptSheetProps) {
  const { t, lang } = useTranslation();
  const { data: ssbProfile } = useSsbProfile();
  const billQuery = useStudentBill(billId);
  const paymentsQuery = useStudentBillPayments(billId);
  const receiptQuery = useStudentBillReceipt(billId, { enabled: open });
  const paymentMethodsQuery = useStudentPaymentMethods();
  const downloadReceipt = useDownloadBillReceipt();
  const proofsQuery = useStudentPaymentProofs(open ? billId : null);

  const receipt = receiptQuery.data ?? null;
  const bill = receipt?.bill
    ? {
        ...billQuery.data,
        ...receipt.bill,
        student: receipt.bill.student ?? billQuery.data?.student ?? null,
        bill_type: receipt.bill.bill_type ?? billQuery.data?.bill_type ?? null,
      }
    : (billQuery.data ?? null);
  const payments = Array.isArray(paymentsQuery.data)
    ? paymentsQuery.data
    : Array.isArray(billQuery.data?.payments)
      ? billQuery.data.payments
      : [];
  const latestPayment = payments[0];
  const paymentAttempts = billQuery.data?.payment_attempts ?? [];
  const linkedAttempt = latestPayment
    ? paymentAttempts.find((attempt) => attempt.id === latestPayment.payment_attempt_id) ??
      paymentAttempts.find((attempt) => attempt.payment_id === latestPayment.id) ??
      paymentAttempts.find(
        (attempt) =>
          attempt.payment_method_id === latestPayment.payment_method_id &&
          isAttemptPaid(attempt),
      ) ??
      null
    : null;
  const latestPaidAttempt = [...paymentAttempts].reverse().find(isAttemptPaid) ?? null;
  const receiptAttempt = linkedAttempt ?? latestPaidAttempt;
  const paymentMethodById = paymentMethodsQuery.data?.find(
    (method) =>
      method.id === latestPayment?.payment_method_id ||
      method.id === receiptAttempt?.payment_method_id,
  );
  const receiptPaymentChannel =
    getAttemptMethodCode(receiptAttempt) ||
    latestPayment?.payment_method?.code ||
    paymentMethodById?.code ||
    latestPayment?.channel ||
    latestPayment?.method ||
    "";
  const tenantName = (ssbProfile?.name?.trim() || "Liga Top Skor").replace(/\bSSB\b/g, "Akademi");
  const tenantLogo = receipt?.logo_url?.trim() || ssbProfile?.image?.trim() || "/images/logo-lts-emblem.png";
  const paidAmount = bill
    ? bill.total_paid || getPaymentAmount(latestPayment) || bill.amount_due
    : 0;
  // Biaya yang ditanggung siswa hanya ada di bukti QRIS; fee_amount di riwayat bukan angka ini.
  const paidProofs = (proofsQuery.data ?? []).filter((proof) => proof.status === "paid");
  const adminFee = paidProofs.reduce((sum, proof) => sum + proof.payer_fee_amount, 0);
  const scholarship = bill ? getBillScholarship(bill) : null;
  // Nothing was paid on a fully covered bill, so it has no payment method to show.
  const coveredByScholarship =
    Boolean(scholarship?.fullyCovered) && paidAmount <= 0 && paidProofs.length === 0;
  const animatedAmount = useCountUp(
    paidAmount,
    undefined,
    open ? billId : `closed-${billId}`,
  );

  const isLoading =
    Boolean(billId) &&
    !bill &&
    (billQuery.isPending || receiptQuery.isPending);
  const title = bill
    ? getBillTitle(bill, lang)
    : t("student_spp_receipt_title");
  const invoiceNumber = receipt?.invoice_number || bill?.invoice_number || "-";
  const canDownload = Boolean(billId && (getReceiptDownloadUrl(receipt) || receipt || bill));

  const handleDownload = async () => {
    if (!billId) return;

    try {
      const result = await downloadReceipt.mutateAsync({
        billId: receipt?.bill?.id || billId,
        downloadUrl: getReceiptDownloadUrl(receipt),
      });
      const fileName =
        receipt?.invoice_number || receipt?.receipt_number
          ? `kwitansi-${receipt.invoice_number || receipt.receipt_number}.pdf`
          : result.fileName;
      triggerBlobDownload(result.blob, fileName);
      toast.success(t("student_spp_download_success"));
    } catch {
      toast.error(t("student_spp_download_error"));
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} labelledBy="receipt-sheet-title">
      <div className="max-h-[calc(100dvh-6rem)] space-y-4 overflow-y-auto pb-4">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            {t("student_spp_receipt")}
          </p>
          <h2
            id="receipt-sheet-title"
            className="mt-1 text-base font-bold text-slate-900"
          >
            {title}
          </h2>
        </div>

        {isLoading ? (
          <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl bg-slate-50">
            <Loader2 className="mb-2 h-7 w-7 animate-spin text-sky-500" />
            <p className="text-xs font-semibold text-slate-500">
              {t("student_spp_receipt_loading")}
            </p>
          </div>
        ) : !bill ? (
          <div className="flex min-h-40 flex-col items-center justify-center rounded-2xl bg-slate-50 px-6 text-center">
            <AlertCircle className="mb-2 h-9 w-9 text-rose-300" />
            <p className="text-xs font-semibold text-slate-600">
              {t("student_spp_receipt_error")}
            </p>
            <button
              type="button"
              onClick={() => {
                void billQuery.refetch();
                void paymentsQuery.refetch();
                void receiptQuery.refetch();
              }}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t("student_spp_retry")}
            </button>
          </div>
        ) : (
          <article className="overflow-hidden rounded-[24px] bg-white">
            <header className="relative overflow-hidden px-5 pt-5 pb-4 text-white">
              <div
                aria-hidden
                className="absolute inset-0 bg-[linear-gradient(180deg,#16338f_0%,#23489f_18%,#2f5cd8_52%,#1d45c4_100%)]"
              />
              <div
                aria-hidden
                className="absolute inset-0 bg-[radial-gradient(28%_80%_at_0%_40%,rgb(10_28_92_/_0.45),transparent_72%),radial-gradient(30%_80%_at_100%_80%,rgb(8_22_78_/_0.4),transparent_74%)]"
              />

              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={tenantLogo}
                    alt={tenantName}
                    className="size-10 shrink-0 rounded-lg border border-white/20 bg-white object-contain"
                  />
                  <p className="min-w-0 truncate text-[12px] font-bold tracking-wide text-white/90 uppercase">
                    {tenantName}
                  </p>
                </div>
                <p className="shrink-0 text-right text-[11px] font-bold tracking-[0.18em] text-white/70 uppercase">
                  {t("student_spp_receipt")}
                </p>
              </div>

              <p className="relative z-10 mt-5 text-[11px] font-semibold tracking-[0.18em] text-white/65 uppercase">
                {t("student_spp_receipt_title")}
              </p>
              <p className="relative z-10 mt-2 text-3xl font-extrabold tracking-tight tabular-nums">
                {formatIdr(animatedAmount)}
              </p>
              <span className="relative z-10 mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                {coveredByScholarship
                  ? t("student_spp_scholarship_full")
                  : bill.status || t("student_spp_paid")}
              </span>
            </header>

            <dl className="divide-y divide-slate-100 px-5">
              <NotaRow
                label={t("student_spp_invoice")}
                value={invoiceNumber}
              />
              <NotaRow
                label={t("student_spp_nota_student")}
                value={bill.student?.name || "-"}
              />
              <NotaRow
                label={t("student_spp_bill_type")}
                value={bill.bill_type?.name || "-"}
              />
              <NotaRow
                label={
                  coveredByScholarship ? t("student_spp_issued_date") : t("student_spp_nota_date")
                }
                value={
                  formatPaymentDateTime(
                    getPaymentPaidAt(latestPayment) || bill.issued_at,
                    lang,
                  ) ||
                  formatPaymentDate(bill.due_date, lang) ||
                  "-"
                }
              />
              {coveredByScholarship ? null : (
                <NotaRow
                  label={t("student_spp_nota_channel")}
                  value={getPaymentChannelLabel(receiptPaymentChannel, lang)}
                />
              )}
              {scholarship ? (
                <>
                  <NotaRow
                    label={t("student_spp_original_amount")}
                    value={formatIdr(scholarship.originalAmount)}
                  />
                  <NotaRow
                    label={t("student_spp_scholarship")}
                    value={`−${formatIdr(scholarship.discountAmount)}`}
                    valueClassName="text-emerald-700"
                  />
                </>
              ) : null}
              {scholarship && paidProofs.length === 0 ? (
                <NotaRow label={t("student_spp_success_total")} value={formatIdr(paidAmount)} />
              ) : null}
              {paidProofs.length > 0 ? (
                <>
                  <NotaRow label={t("student_spp_qris_principal")} value={formatIdr(paidAmount)} />
                  <NotaRow label={t("student_spp_qris_fee")} value={formatIdr(adminFee)} />
                  <NotaRow label={t("student_spp_success_total")} value={formatIdr(paidAmount + adminFee)} />
                </>
              ) : null}
            </dl>

            {/* {payments.length > 0 ? (
              <div className="space-y-2 border-t border-slate-100 px-5 py-4">
                {payments.map((payment) => (
                  <div
                    key={payment.id}
                    className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3"
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-700">
                        {getPaymentChannelLabel(payment.channel || payment.method, lang)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatPaymentDateTime(getPaymentPaidAt(payment), lang) || "-"}
                      </p>
                    </div>
                    <p className="text-sm font-bold tabular-nums text-slate-900">
                      {formatIdr(getPaymentAmount(payment))}
                    </p>
                  </div>
                ))}
              </div>
            ) : null} */}
          </article>
        )}

        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={!canDownload || downloadReceipt.isPending}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3.5 text-sm font-semibold text-white disabled:opacity-70"
        >
          {downloadReceipt.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Download className="h-4 w-4" />
          )}
          {downloadReceipt.isPending
            ? t("student_spp_downloading")
            : t("student_spp_download_receipt")}
        </button>
      </div>
    </BottomSheet>
  );
}

function NotaRow({
  label,
  value,
  valueClassName = "text-slate-800",
}: {
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="shrink-0 text-xs text-slate-400">{label}</dt>
      <dd className={`max-w-[62%] text-right text-xs font-semibold break-all ${valueClassName}`}>
        {value}
      </dd>
    </div>
  );
}
