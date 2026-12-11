"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, ChevronDown, ChevronRight, Copy, Eye, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { formatIdr } from "@/lib/api/payments/payments.catalog";
import {
  getPaymentErrorCode,
  getPaymentErrorMessage,
  getPaymentErrorStatus,
  getPaymentFieldErrors,
} from "@/lib/api/payments/payments.errors";
import type { StudentBill } from "@/lib/api/payments/payments.schemas";
import {
  useStudentBillQrisQuote,
  useSubmitStudentPaymentProof,
} from "@/lib/api/payments/use-payments";
import { useTranslation } from "@/store/i18n-store";

interface QrisPaymentPanelProps {
  bill: StudentBill;
  /** Bukti terakhir ditolak, jadi tombol kirim berbunyi "unggah ulang". */
  isResubmission: boolean;
  onBack: () => void;
  onSubmitted: (billId: string) => void;
  /** Tagihan sudah berubah di server (404/409/422); muat ulang. */
  onBillChanged: (billId: string) => void;
}

const QRIS_LOGO_SRC = "https://upload.wikimedia.org/wikipedia/commons/e/e1/QRIS_logo.svg";
const MAX_PROOF_SIZE = 5 * 1024 * 1024;
const PROOF_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const STALE_BILL_CODES = ["PAYMENT_ALREADY_SUBMITTED", "BILL_ALREADY_PAID", "BILL_NOT_PAYABLE"];
const FILE_INPUT_CLASS =
  "h-auto min-h-11 cursor-pointer rounded-md bg-white py-2 text-sm file:mr-3 file:cursor-pointer file:rounded-md file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-700";

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/**
 * Waktu bayar = waktu bukti dikirim. Kontrak mewajibkan offset (tanpa offset dibaca UTC)
 * dan backend menolak waktu di masa depan, jadi dimundurkan satu menit untuk jam HP
 * yang sedikit lebih cepat.
 */
function paidAtNow() {
  const date = new Date(Date.now() - 60_000);
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? "+" : "-";
  const absolute = Math.abs(offset);
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
  return `${day}T${time}${sign}${pad(Math.floor(absolute / 60))}:${pad(absolute % 60)}`;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">
      {message}
    </p>
  );
}

export function QrisPaymentPanel({
  bill,
  isResubmission,
  onBack,
  onSubmitted,
  onBillChanged,
}: QrisPaymentPanelProps) {
  const { t } = useTranslation();
  const quoteQuery = useStudentBillQrisQuote(bill.id);
  const submitProof = useSubmitStudentPaymentProof();
  const quote = quoteQuery.data;
  const imageUrl = quote?.qris.image_url ?? "";

  const [failedImageUrl, setFailedImageUrl] = useState("");
  const [proofImage, setProofImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(true);
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const quoteStatus = getPaymentErrorStatus(quoteQuery.error);
  useEffect(() => {
    if (quoteStatus === 404) onBillChanged(bill.id);
  }, [bill.id, onBillChanged, quoteStatus]);

  const clearProof = (error?: string) => {
    setProofImage(null);
    setPreviewUrl(null);
    setFieldErrors((current) => ({ ...current, proof_file: error ?? "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleProofChange = (file: File | null) => {
    if (!file) return clearProof();
    if (!PROOF_MIMES.has(file.type)) return clearProof(t("student_spp_qris_proof_invalid"));
    if (file.size > MAX_PROOF_SIZE) return clearProof(t("student_spp_qris_proof_too_large"));

    setProofImage(file);
    setPreviewUrl(URL.createObjectURL(file));
    setPreviewOpen(true);
    setFieldErrors((current) => ({ ...current, proof_file: "" }));
  };

  const copyTotal = () => {
    if (!quote) return;
    void navigator.clipboard.writeText(String(quote.total_amount));
    toast.success(t("student_spp_qris_total_copied"));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!quote || submitProof.isPending) return;

    if (!proofImage) {
      setFieldErrors({ proof_file: t("student_spp_qris_proof_required") });
      return;
    }
    setFieldErrors({});

    const formData = new FormData();
    formData.set("proof_file", proofImage);
    formData.set("paid_at", paidAtNow());
    // Nominal pokok, bukan total transfer.
    formData.set("amount", String(quote.principal_amount));
    if (notes.trim()) formData.set("notes", notes.trim());

    try {
      const response = await submitProof.mutateAsync({ billId: bill.id, formData });
      toast.success(response.message || t("student_spp_qris_submitted"));
      onSubmitted(bill.id);
    } catch (error) {
      const errors = getPaymentFieldErrors(error);
      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        // paid_at diisi otomatis, jadi tidak ada kolom untuk menampilkan errornya.
        if (errors.paid_at) toast.error(t("student_spp_qris_paid_at_rejected"));
        return;
      }

      toast.error(getPaymentErrorMessage(error, t("student_spp_toast_confirm_error")));
      const code = getPaymentErrorCode(error);
      if (STALE_BILL_CODES.includes(code) || getPaymentErrorStatus(error) === 404) {
        onBillChanged(bill.id);
      } else if (code === "AMOUNT_EXCEEDS_OUTSTANDING") {
        void quoteQuery.refetch();
      }
    }
  };

  const imageFailed = Boolean(imageUrl) && failedImageUrl === imageUrl;
  const retryQuote = () => {
    setFailedImageUrl("");
    void quoteQuery.refetch();
  };

  return (
    <section className="overflow-hidden rounded-[28px] bg-white shadow-[0_12px_40px_rgba(15,23,42,0.06)]" aria-live="polite">
      <div className="px-5 pt-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full pr-3 text-xs font-semibold text-slate-600 transition-colors hover:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t("student_spp_qris_back_to_methods")}</span>
        </button>
      </div>

      <div className="space-y-5 p-5 pt-3">
        <div className="flex min-h-14 items-center justify-between gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={QRIS_LOGO_SRC}
            alt="QRIS, QR Code Standar Pembayaran Nasional"
            className="h-9 w-auto max-w-[68%] object-contain object-left"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo-lts-emblem.png" alt="Liga Top Skor" className="size-12 shrink-0 object-contain" />
        </div>

        {!quote ? (
          quoteQuery.isError ? (
            <div className="rounded-2xl bg-rose-50 p-4 text-sm leading-5 text-rose-800" role="alert">
              <p>{getPaymentErrorMessage(quoteQuery.error, t("student_spp_qris_load_error"))}</p>
              <button type="button" className="mt-2 min-h-11 font-semibold underline underline-offset-4" onClick={retryQuote}>
                {t("student_spp_qris_retry")}
              </button>
            </div>
          ) : (
            <div className="mx-auto flex aspect-square w-full max-w-72 flex-col items-center justify-center gap-3 rounded-2xl bg-slate-50 text-sm text-slate-500" role="status" aria-busy="true">
              <Loader2 className="h-7 w-7 animate-spin text-blue-700" aria-hidden="true" />
              <span>{t("student_spp_qris_loading")}</span>
            </div>
          )
        ) : (
          <>
            {imageUrl && !imageFailed ? (
              <div className="mx-auto flex aspect-square w-full max-w-72 items-center justify-center rounded-[22px] bg-slate-50 p-3">
                {/* URL QRIS berumur pendek, jadi tidak lewat optimasi gambar Next. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt={t("student_spp_qris_image_alt")}
                  onError={() => setFailedImageUrl(imageUrl)}
                  className="aspect-square w-full object-contain"
                />
              </div>
            ) : (
              <div className="rounded-2xl bg-amber-50 p-4 text-sm leading-5 text-amber-900" role="status">
                <p>{t("student_spp_qris_load_error")}</p>
                <button type="button" className="mt-2 min-h-11 font-semibold underline underline-offset-4" onClick={retryQuote}>
                  {t("student_spp_qris_retry")}
                </button>
              </div>
            )}

            <div className="space-y-1 text-center">
              <p className="text-base font-semibold text-slate-900">
                {quote.qris.merchant_name || quote.qris.name || "Liga Top Skor"}
              </p>
              <p className="whitespace-pre-line text-sm leading-6 text-slate-500">
                {quote.qris.instructions?.trim() || t("student_spp_qris_instruction")}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4">
              <span className="block text-xs font-medium text-slate-500">{t("student_spp_qris_total_transfer")}</span>
              <div className="mt-1 flex items-center justify-between gap-3">
                <strong className="text-2xl font-extrabold tabular-nums text-slate-900">
                  {formatIdr(quote.total_amount)}
                </strong>
                <button
                  type="button"
                  onClick={copyTotal}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("student_spp_copy")}</span>
                </button>
              </div>
              <dl className="mt-3 space-y-1.5 border-t border-slate-200 pt-3 text-xs text-slate-500">
                <div className="flex justify-between gap-3">
                  <dt>{t("student_spp_qris_principal")}</dt>
                  <dd className="font-semibold tabular-nums text-slate-700">{formatIdr(quote.principal_amount)}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>{t("student_spp_qris_fee")}</dt>
                  <dd className="font-semibold tabular-nums text-slate-700">{formatIdr(quote.payer_fee_amount)}</dd>
                </div>
              </dl>
            </div>

            <form noValidate onSubmit={handleSubmit} className="space-y-4 border-t border-slate-100 pt-5">
              <p className="text-sm leading-5 text-slate-600">{t("student_spp_qris_scan_then_submit")}</p>

              <div>
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <label htmlFor="student-spp-qris-proof" className="text-sm font-semibold text-slate-900">
                    {t("student_spp_qris_proof_label")}
                  </label>
                  <span className="text-[11px] font-semibold text-rose-700">{t("student_spp_qris_proof_required_badge")}</span>
                </div>
                <Input
                  ref={fileInputRef}
                  id="student-spp-qris-proof"
                  type="file"
                  required
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  onChange={(event) => handleProofChange(event.currentTarget.files?.[0] ?? null)}
                  disabled={submitProof.isPending}
                  aria-describedby="student-spp-qris-proof-note"
                  aria-invalid={Boolean(fieldErrors.proof_file)}
                  className={FILE_INPUT_CLASS}
                />
                <p id="student-spp-qris-proof-note" className="mt-2 text-xs text-slate-500">
                  {t("student_spp_qris_proof_note")}
                </p>
                {proofImage ? (
                  <div className="mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                    <div className="flex min-h-11 items-center gap-2">
                      <button
                        type="button"
                        aria-expanded={previewOpen}
                        onClick={() => setPreviewOpen((open) => !open)}
                        className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-sm font-medium text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                      >
                        <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{t("student_spp_qris_proof_toggle")}</span>
                        <ChevronDown className={`ml-auto h-4 w-4 shrink-0 transition-transform ${previewOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => clearProof()}
                        disabled={submitProof.isPending}
                        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-rose-600 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t("student_spp_qris_proof_remove")}</span>
                      </button>
                    </div>
                    {previewOpen && previewUrl ? (
                      <div className="mt-2 flex min-h-36 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={previewUrl} alt={t("student_spp_qris_proof_preview")} className="max-h-[28rem] w-full object-contain" />
                      </div>
                    ) : null}
                  </div>
                ) : null}
                <FieldError id="student-spp-qris-proof-error" message={fieldErrors.proof_file} />
              </div>

              <div>
                <label htmlFor="student-spp-qris-notes" className="mb-2 flex items-baseline justify-between gap-3 text-sm font-semibold text-slate-900">
                  <span>{t("student_spp_qris_notes")}</span>
                  <span className="text-[11px] font-medium text-slate-400">{t("student_spp_optional")}</span>
                </label>
                <textarea
                  id="student-spp-qris-notes"
                  value={notes}
                  rows={3}
                  maxLength={2000}
                  onChange={(event) => setNotes(event.currentTarget.value)}
                  disabled={submitProof.isPending}
                  aria-invalid={Boolean(fieldErrors.notes)}
                  className="w-full select-text rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                />
                <FieldError id="student-spp-qris-notes-error" message={fieldErrors.notes} />
              </div>

              <FieldError id="student-spp-qris-amount-error" message={fieldErrors.amount} />

              <button
                type="submit"
                disabled={submitProof.isPending || !proofImage}
                aria-busy={submitProof.isPending}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0b1220] py-4 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(15,23,42,0.18)] transition-all hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {submitProof.isPending ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
                <span>
                  {submitProof.isPending
                    ? t("student_spp_qris_sending")
                    : isResubmission
                      ? t("student_spp_qris_resubmit")
                      : t("student_spp_qris_confirm")}
                </span>
                {!submitProof.isPending ? <ChevronRight className="h-4 w-4" /> : null}
              </button>
            </form>
          </>
        )}
      </div>
    </section>
  );
}
