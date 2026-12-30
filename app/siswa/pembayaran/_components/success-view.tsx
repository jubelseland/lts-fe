"use client";

import type { CSSProperties } from "react";
import { useMemo } from "react";
import { CheckCheck, GraduationCap } from "lucide-react";
import {
  formatIdr,
  formatPaymentDateTime,
  getBillTitle,
  getPaymentAmount,
  getPaymentChannelLabel,
  getPaymentPaidAt,
} from "@/lib/api/payments/payments.catalog";
import type {
  StudentBill,
  StudentBillDetail,
  StudentPaymentProof,
} from "@/lib/api/payments/payments.schemas";
import { getBillScholarship } from "@/lib/api/payments/payments.scholarship";
import { useTranslation } from "@/store/i18n-store";
import { useCountUp } from "../_utils/use-count-up";
import styles from "./success-view.module.css";

interface SuccessViewProps {
  bill: StudentBill;
  selectedChannel?: string;
  /** Bukti QRIS yang baru disetujui; kosong untuk pembayaran VA. */
  proof: StudentPaymentProof | null;
  onHome: () => void;
}

const CONFETTI_COLORS = [
  "#f43f5e",
  "#fb7185",
  "#f97316",
  "#facc15",
  "#a3e635",
  "#22c55e",
  "#2dd4bf",
  "#38bdf8",
  "#6366f1",
  "#a855f7",
  "#ec4899",
  "#fbbf24",
];

function makeConfetti(seed: string, count = 64) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const next = () => {
    hash = Math.imul(hash ^ (hash >>> 15), hash | 1);
    hash ^= hash + Math.imul(hash ^ (hash >>> 7), hash | 61);
    return ((hash ^ (hash >>> 14)) >>> 0) / 4294967296;
  };

  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + (next() - 0.5) * 0.55;
    const distance = 70 + next() * 280;
    return {
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance * 0.92 - 20,
      rot: Math.round((next() - 0.5) * 780),
      fall: 220 + Math.floor(next() * 280),
      drift: Math.round((next() - 0.5) * 90),
      spin: Math.round((next() - 0.5) * 240),
      color: CONFETTI_COLORS[Math.floor(next() * CONFETTI_COLORS.length)],
      delay: `${Math.floor(next() * 220)}ms`,
      duration: `${2600 + Math.floor(next() * 1400)}ms`,
      w: 4 + Math.floor(next() * 8),
      h: 8 + Math.floor(next() * 12),
      round: next() > 0.62,
    };
  });
}

function getBillPayments(bill: StudentBill) {
  return "payments" in bill && Array.isArray((bill as StudentBillDetail).payments)
    ? (bill as StudentBillDetail).payments
    : [];
}

/** Tagihan yang ditanggung penuh beasiswa bernilai Rp0; jangan jatuh ke nominal sebelum potongan. */
function settledAmount(bill: StudentBill) {
  const latest = getBillPayments(bill)[0];
  const candidates = [
    getPaymentAmount(latest),
    bill.total_paid,
    bill.amount_due,
  ];
  return candidates.find((value) => typeof value === "number" && value > 0) ?? 0;
}

export function SuccessView({ bill, selectedChannel, proof, onHome }: SuccessViewProps) {
  const { t, lang } = useTranslation();
  const amount = proof ? proof.total_amount : settledAmount(bill);
  const animatedAmount = useCountUp(amount, undefined, `success-${bill.id}`);
  const latest = getBillPayments(bill)[0];
  const method =
    latest?.payment_method?.code || latest?.channel || latest?.method || selectedChannel;
  const paidAt =
    formatPaymentDateTime(getPaymentPaidAt(latest), lang) ||
    formatPaymentDateTime(bill.issued_at, lang) ||
    "-";
  const pieces = useMemo(() => makeConfetti(`${bill.id}-${amount}`, 64), [amount, bill.id]);
  const scholarship = getBillScholarship(bill);
  // A fully covered bill was never paid, so there is no method and nothing "paid" to announce.
  const coveredByScholarship = Boolean(scholarship?.fullyCovered) && !proof && amount <= 0;
  const HeroIcon = coveredByScholarship ? GraduationCap : CheckCheck;

  return (
    <div className={`animate-in fade-in slide-in-from-bottom-3 ${styles.shell}`}>
      <div className={styles.burst} aria-hidden>
        {pieces.map((piece, index) => (
          <span
            key={index}
            className={styles.piece}
            style={
              {
                width: piece.w,
                height: piece.h,
                background: piece.color,
                borderRadius: piece.round ? 999 : 2,
                animationDelay: piece.delay,
                animationDuration: piece.duration,
                "--x": `${piece.x}px`,
                "--y": `${piece.y}px`,
                "--rot": `${piece.rot}deg`,
                "--fall": `${piece.fall}px`,
                "--drift": `${piece.drift}px`,
                "--spin": `${piece.spin}deg`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <section className={styles.hero} aria-label={t("student_spp_success_title")}>
        <div className={styles.checkWrap}>
          <span className={styles.check}>
            <HeroIcon className="h-9 w-9" strokeWidth={2.4} aria-hidden />
          </span>
        </div>

        <span className={styles.kicker}>{t("student_spp_success_kicker")}</span>
        <h2 className={styles.title}>
          {coveredByScholarship
            ? t("student_spp_success_title_scholarship")
            : t("student_spp_success_title")}
        </h2>
        <p className={styles.paid}>
          {coveredByScholarship
            ? t("student_spp_success_paid_scholarship")
            : t("student_spp_success_paid").replace("{amount}", formatIdr(animatedAmount))}
        </p>
      </section>

      <section className={styles.details}>
        <p className={styles.detailsTitle}>{t("student_spp_success_details")}</p>
        <div className={styles.row}>
          <span className={styles.label}>{t("student_spp_bill_type")}</span>
          <span className={styles.value}>{bill.bill_type?.name || getBillTitle(bill, lang)}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>{t("student_spp_invoice")}</span>
          <span className={styles.value}>{bill.invoice_number || "-"}</span>
        </div>
        {coveredByScholarship ? null : (
          <div className={styles.row}>
            <span className={styles.label}>{t("student_spp_nota_channel")}</span>
            <span className={styles.value}>{getPaymentChannelLabel(method, lang)}</span>
          </div>
        )}
        <div className={styles.row}>
          <span className={styles.label}>
            {coveredByScholarship ? t("student_spp_issued_date") : t("student_spp_nota_date")}
          </span>
          <span className={styles.value}>{paidAt}</span>
        </div>
        {scholarship ? (
          <>
            <div className={styles.row}>
              <span className={styles.label}>{t("student_spp_original_amount")}</span>
              <span className={styles.value}>{formatIdr(scholarship.originalAmount)}</span>
            </div>
            <div className={styles.row}>
              <span className={styles.label}>{t("student_spp_scholarship")}</span>
              <span className={`${styles.value} ${styles.discount}`}>
                −{formatIdr(scholarship.discountAmount)}
              </span>
            </div>
          </>
        ) : null}
        {proof ? (
          <>
            <div className={styles.row}>
              <span className={styles.label}>{t("student_spp_qris_principal")}</span>
              <span className={styles.value}>{formatIdr(proof.principal_amount)}</span>
            </div>
            <div className={styles.row}>
              <span className={styles.label}>{t("student_spp_qris_fee")}</span>
              <span className={styles.value}>{formatIdr(proof.payer_fee_amount)}</span>
            </div>
          </>
        ) : null}
        <div className={styles.row}>
          <span className={styles.label}>{t("student_spp_success_total")}</span>
          <span className={`${styles.value} ${styles.total}`}>{formatIdr(animatedAmount)}</span>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>{t("student_spp_success_status")}</span>
          <span className={styles.status}>
            {coveredByScholarship ? t("student_spp_scholarship_full") : t("student_spp_paid")}
          </span>
        </div>
      </section>

      <div className={styles.footer}>
        <button type="button" className={styles.cta} onClick={onHome}>
          {t("student_spp_success_home")}
        </button>
      </div>
    </div>
  );
}
