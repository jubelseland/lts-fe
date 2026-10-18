"use client";

import { useState } from "react";
import { Check, Copy, Loader2, QrCode, ShieldCheck } from "lucide-react";
import { Great_Vibes } from "next/font/google";
import { toast } from "sonner";
import { useSsbProfile } from "@/lib/api/home/use-home";
import { STATIC_QRIS_SRC } from "@/lib/api/marketplace/marketplace.catalog";
import {
  formatIdr,
  formatPaymentCode,
  getAttemptMethodCode,
  getAttemptPaymentCode,
  getAttemptQrisSrc,
  getBillPayAmount,
  getBillTitle,
  getPaymentChannelLabel,
} from "@/lib/api/payments/payments.catalog";
import type { StudentBill, StudentPaymentAttempt } from "@/lib/api/payments/payments.schemas";
import { useTranslation } from "@/store/i18n-store";
import { useCountUp } from "../_utils/use-count-up";
import styles from "./instruction-panel.module.css";

const signature = Great_Vibes({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

interface InstructionViewProps {
  bill: StudentBill;
  attempt: StudentPaymentAttempt | null;
  selectedChannel?: string;
  isCheckingStatus: boolean;
  onCheckStatus: () => void;
}

function resolveUiMethod(selectedChannel?: string, attemptChannel?: string | null, hasQris?: boolean) {
  const selected = String(selectedChannel || "").trim().toLowerCase();
  if (
    selected === "qris" ||
    selected === "va" ||
    selected === "cash" ||
    selected === "transfer" ||
    selected === "credit_card" ||
    selected === "cc" ||
    selected === "card"
  ) {
    if (selected === "cc" || selected === "card") return "credit_card";
    return selected;
  }
  const channel = String(attemptChannel || "").trim().toLowerCase();
  if (channel === "cash") return "cash";
  if (channel === "qris") return "qris";
  if (hasQris) return "qris";
  if (channel === "credit_card" || channel === "cc" || /credit|kredit/.test(channel)) return "credit_card";
  if (channel === "transfer") return "transfer";
  return "va";
}

export function InstructionView({
  bill,
  attempt,
  selectedChannel,
  isCheckingStatus,
  onCheckStatus,
}: InstructionViewProps) {
  const { t, lang } = useTranslation();
  const { data: ssbProfile } = useSsbProfile();
  const rawTenantName = ssbProfile?.name?.trim() || "";
  const tenantName =
    !rawTenantName || rawTenantName.toLowerCase().includes("binna")
      ? "Liga TopSkor"
      : rawTenantName.replace(/\bSSB\b/g, "Akademi");
  const [copied, setCopied] = useState(false);
  const title = getBillTitle(bill, lang);
  const billName = bill.bill_type?.name?.trim() || title;
  const amount = getBillPayAmount(bill);
  const animatedAmount = useCountUp(amount, undefined, bill.id);
  const qrisSrc = getAttemptQrisSrc(attempt);
  const uiMethod = resolveUiMethod(
    selectedChannel || getAttemptMethodCode(attempt),
    getAttemptMethodCode(attempt) || attempt?.channel,
    Boolean(qrisSrc),
  );
  const channelLabel = getPaymentChannelLabel(uiMethod, lang);
  const isQris = uiMethod === "qris";
  const isCash = uiMethod === "cash";
  const isCreditCard = uiMethod === "credit_card";
  const qrImage = qrisSrc || (isQris ? STATIC_QRIS_SRC : "");
  const paymentCode = getAttemptPaymentCode(attempt, bill);
  const displayCode = formatPaymentCode(paymentCode);

  const kicker = isCash
    ? t("student_spp_pending_cash")
    : isQris
      ? t("student_spp_pending_qris")
      : isCreditCard
        ? t("student_spp_pending_card")
        : t("student_spp_pending_transfer");

  const hint = isCash
    ? t("student_spp_cash_instruction")
    : isCreditCard
      ? t("student_spp_card_instruction")
      : t("student_spp_validation_notice");

  const handleCopy = () => {
    if (!paymentCode) return;
    void navigator.clipboard.writeText(paymentCode);
    setCopied(true);
    toast.success(t("student_spp_toast_copied_code"));
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <div className={`animate-in fade-in slide-in-from-bottom-3 ${styles.shell}`}>
      <section className={styles.panel} aria-label={t("student_spp_waiting_payment")}>
        <span className={styles.kicker}>{kicker}</span>
        <h2 className={styles.title}>{channelLabel}</h2>
        <div className={styles.meta}>
          <p className={styles.billName}>{billName}</p>
          {bill.invoice_number ? (
            <p className={styles.invoice}>
              <span className={styles.invoiceLabel}>{t("student_spp_invoice")}</span>
              <span className={styles.invoiceNo}>{bill.invoice_number}</span>
            </p>
          ) : null}
        </div>

        <span className={styles.label}>{t("student_spp_total_to_pay")}</span>
        <p className={styles.amount}>{formatIdr(animatedAmount)}</p>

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

        {!isQris ? <p className={styles.hint}>{hint}</p> : null}
      </section>

      {isQris ? (
        <div className={styles.sheet}>
          <div className={styles.qr}>
            <div className={styles.qrFrame}>
              {qrImage.startsWith("http") || qrImage.startsWith("data:") || qrImage.startsWith("/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrImage} alt="QRIS" />
              ) : (
                <QrCode className="text-slate-900" />
              )}
            </div>
            <p className={styles.qrHint}>{t("student_spp_qris_instruction")}</p>
          </div>
        </div>
      ) : null}

      <button
        type="button"
        className={styles.cta}
        onClick={onCheckStatus}
        disabled={isCheckingStatus}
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
