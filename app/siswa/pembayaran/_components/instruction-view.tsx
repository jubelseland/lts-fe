"use client";

import { useState } from "react";
import { Check, Clock3, Copy, Loader2, ShieldCheck } from "lucide-react";
import { Great_Vibes } from "next/font/google";
import { toast } from "sonner";
import { useSsbProfile } from "@/lib/api/home/use-home";
import {
  formatIdr,
  formatPaymentCode,
  formatPaymentDateTime,
  getAttemptPaymentCode,
  getBillPayAmount,
  getBillTitle,
  getPaymentChannelLabel,
} from "@/lib/api/payments/payments.catalog";
import { isVaPending } from "@/lib/api/payments/payments.flow";
import type { StudentBill, StudentPaymentProof } from "@/lib/api/payments/payments.schemas";
import { useTranslation } from "@/store/i18n-store";
import { useCountUp } from "../_utils/use-count-up";
import styles from "./instruction-panel.module.css";

const signature = Great_Vibes({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const QRIS_LOGO_SRC = "https://upload.wikimedia.org/wikipedia/commons/e/e1/QRIS_logo.svg";

interface InstructionViewProps {
  bill: StudentBill;
  /** Bukti QRIS yang menunggu verifikasi. */
  proof: StudentPaymentProof | null;
  isCheckingStatus: boolean;
  onCheckStatus: () => void;
}

export function InstructionView({
  bill,
  proof,
  isCheckingStatus,
  onCheckStatus,
}: InstructionViewProps) {
  const { t, lang } = useTranslation();
  const { data: ssbProfile } = useSsbProfile();
  const tenantName = (ssbProfile?.name?.trim() || "Liga Top Skor").replace(/\bSSB\b/g, "Akademi");
  const [copied, setCopied] = useState(false);
  const billName = bill.bill_type?.name?.trim() || getBillTitle(bill, lang);
  // VA hanya bila memang ada attempt BTN yang berjalan; sisanya menunggu verifikasi umum.
  const mode = proof ? "qris" : isVaPending(bill) ? "va" : "review";
  const amount = proof ? proof.total_amount : getBillPayAmount(bill);
  const animatedAmount = useCountUp(amount, undefined, bill.id);

  const paymentCode = mode === "va" ? getAttemptPaymentCode(null, bill, "va") : "";
  const displayCode = paymentCode
    ? formatPaymentCode(paymentCode)
    : t("student_spp_btn_va_pending_code");

  const handleCopy = () => {
    if (!paymentCode) return;
    void navigator.clipboard.writeText(paymentCode);
    setCopied(true);
    toast.success(t("student_spp_toast_copied_code"));
    setTimeout(() => setCopied(false), 3000);
  };

  const proofRows: Array<[string, string]> = proof
    ? [
        [t("student_spp_qris_principal"), formatIdr(proof.principal_amount)],
        [t("student_spp_qris_fee"), formatIdr(proof.payer_fee_amount)],
        [t("student_spp_qris_submitted_at"), formatPaymentDateTime(proof.submitted_at, lang) || "-"],
      ]
    : [];

  return (
    <div className={`animate-in fade-in slide-in-from-bottom-3 ${styles.shell}`}>
      <section className={styles.panel} aria-label={t("student_spp_waiting_payment")}>
        <span className={styles.kicker}>
          {mode === "qris"
            ? t("student_spp_pending_qris")
            : mode === "va"
              ? t("student_spp_pending_transfer")
              : t("student_spp_pending_review")}
        </span>
        <h2 className={styles.title}>
          {mode === "va" ? getPaymentChannelLabel("va", lang) : t("student_spp_qris_waiting_title")}
        </h2>
        <div className={styles.meta}>
          <p className={styles.billName}>{billName}</p>
          {bill.invoice_number ? (
            <p className={styles.invoice}>
              <span className={styles.invoiceLabel}>{t("student_spp_invoice")}</span>
              <span className={styles.invoiceNo}>{bill.invoice_number}</span>
            </p>
          ) : null}
        </div>

        <span className={styles.label}>
          {mode === "qris"
            ? t("student_spp_qris_total_transferred")
            : mode === "va"
              ? t("student_spp_total_to_pay")
              : t("student_spp_review_amount")}
        </span>
        <p className={styles.amount}>{formatIdr(animatedAmount)}</p>

        {mode === "va" ? (
          <>
            <div className={styles.glass}>
              <div className={styles.glassTop}>
                <span className={styles.marks} aria-hidden>
                  <span className={styles.chip} />
                  <svg className={styles.nfc} viewBox="0 0 24 24" fill="none">
                    <path d="M7 8.2c2.2 1.9 2.2 5.7 0 7.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    <path d="M10.4 5.6c3.4 3 3.4 9.8 0 12.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                    <path d="M13.8 3.2c4.6 4 4.6 13.6 0 17.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </span>
                <button
                  type="button"
                  className={styles.copy}
                  onClick={handleCopy}
                  disabled={!paymentCode}
                  aria-label={t("student_spp_copy")}
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>

              <div className={styles.glassBody}>
                <span className={styles.codeLabel}>{t("student_spp_payment_code")}</span>
                <span className={styles.code}>{displayCode}</span>
              </div>

              <div className={styles.signBand}>
                <span className={`${styles.sign} ${signature.className}`}>{tenantName}</span>
              </div>
            </div>

            <p className={styles.hint}>{t("student_spp_validation_notice")}</p>
          </>
        ) : null}
      </section>

      {mode === "review" ? (
        <div className={styles.sheet}>
          <div className={`${styles.qrisPending} ${styles.reviewPending}`} role="status">
            <span className={styles.qrisPendingIcon} aria-hidden="true">
              <Clock3 />
            </span>
            <p>{t("student_spp_review_waiting")}</p>
          </div>
        </div>
      ) : null}

      {proof ? (
        <div className={styles.sheet}>
          <div className={styles.proofHead}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.qrisLogo} src={QRIS_LOGO_SRC} alt="QRIS, QR Code Standar Pembayaran Nasional" />
          </div>
          <div className={styles.qrisPending} role="status">
            <span className={styles.qrisPendingIcon} aria-hidden="true">
              <Clock3 />
            </span>
            <p>{t("student_spp_qris_waiting_verification")}</p>
          </div>
          <dl className={styles.proofRows}>
            {proofRows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}

      <button
        type="button"
        className={styles.cta}
        onClick={onCheckStatus}
        disabled={isCheckingStatus}
        aria-busy={isCheckingStatus}
      >
        {isCheckingStatus ? (
          <Loader2 className="h-5 w-5 animate-spin" />
        ) : (
          <ShieldCheck className="h-5 w-5" />
        )}
        <span>{t("student_spp_check_status")}</span>
      </button>
    </div>
  );
}
