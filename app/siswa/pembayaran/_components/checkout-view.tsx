"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Banknote,
  CalendarDays,
  Check,
  ChevronRight,
  Copy,
  CreditCard,
  FileText,
  Landmark,
  QrCode,
} from "lucide-react";
import { toast } from "sonner";
import {
  formatIdr,
  formatPaymentDate,
  getBillPayAmount,
  getBillTitle,
  getPaymentChannelLabel,
  type CheckoutPaymentMethod,
} from "@/lib/api/payments/payments.catalog";
import type { StudentBill } from "@/lib/api/payments/payments.schemas";
import { useTranslation } from "@/store/i18n-store";
import styles from "./checkout-wallet.module.css";
import { InvoiceSheet } from "./invoice-sheet";
import { useCountUp } from "../_utils/use-count-up";

interface CheckoutViewProps {
  bill: StudentBill;
  methods: CheckoutPaymentMethod[];
  selectedChannel: string;
  isSubmitting: boolean;
  onSelectChannel: (channel: string) => void;
  onSubmit: () => void;
}

const METHOD_ICONS: Record<string, typeof QrCode> = {
  qris: QrCode,
  va: Landmark,
  transfer: ArrowLeftRight,
  credit_card: CreditCard,
  cash: Banknote,
};

const HEM_SEAM = "M18 34 H372";
const CARD_SWAP_MS = 460;
const MAX_STACK_CARDS = 2;

/** Bibir saku digambar berlapis: tiap lapisan mengikuti lengkung yang sama, digeser turun. */
function lipCurve(offsetY: number) {
  const top = offsetY.toFixed(1);
  const dip = (40 + offsetY).toFixed(1);
  return `M22 ${top} H56 C118 ${top} 150 ${dip} 195 ${dip} C240 ${dip} 272 ${top} 334 ${top} H368`;
}

export function CheckoutView({
  bill,
  methods,
  selectedChannel,
  isSubmitting,
  onSelectChannel,
  onSubmit,
}: CheckoutViewProps) {
  const { t, lang } = useTranslation();
  const lipId = useId().replace(/:/g, "");
  const title = getBillTitle(bill, lang);
  const amount = getBillPayAmount(bill);
  const animatedAmount = useCountUp(amount, undefined, bill.id);
  const selected =
    methods.find(
      (method) =>
        method.id === selectedChannel ||
        method.kind === selectedChannel ||
        method.paymentMethodId === selectedChannel,
    ) ??
    methods[0] ??
    null;
  const dueLabel = formatPaymentDate(bill.due_date, lang);

  /** 2 kartu belakang + 1 kartu depan = 3 lapis. */
  const stackedCards = methods
    .filter((method) => method.paymentMethodId !== selected?.paymentMethodId)
    .slice(0, MAX_STACK_CARDS);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [leavingCard, setLeavingCard] = useState<CheckoutPaymentMethod | null>(
    null,
  );
  const shownCardRef = useRef(selected?.paymentMethodId ?? "");

  useEffect(() => {
    if (!selected || shownCardRef.current === selected.paymentMethodId) return;

    const previous =
      methods.find(
        (method) => method.paymentMethodId === shownCardRef.current,
      ) ?? null;
    shownCardRef.current = selected.paymentMethodId;
    setLeavingCard(previous);

    const timer = window.setTimeout(() => setLeavingCard(null), CARD_SWAP_MS);
    return () => window.clearTimeout(timer);
  }, [methods, selected]);

  const copyInvoice = () => {
    if (!bill.invoice_number) return;
    void navigator.clipboard.writeText(bill.invoice_number);
    toast.success(t("student_spp_toast_copied_invoice"));
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-3 space-y-6 duration-200">
      <div className={styles.wallet}>
        <div className={styles.cover} aria-hidden />

        {stackedCards.map((method, index) => (
          <div
            key={method.paymentMethodId}
            className={styles.stack}
            data-depth={stackedCards.length - index}
            aria-hidden
          />
        ))}

        {leavingCard ? (
          <article
            key={`${leavingCard.paymentMethodId}-leaving`}
            className={`${styles.card} ${styles.cardLeaving}`}
            aria-hidden
          >
            <h3 className={styles.cardTitle}>{title}</h3>
            <span className={styles.cardBadge}>{leavingCard.badge}</span>
          </article>
        ) : null}

        <article
          key={selected?.paymentMethodId ?? "empty"}
          className={styles.card}
        >
          <h3 className={styles.cardTitle}>{title}</h3>
          <span className={styles.cardBadge}>{selected?.badge ?? "PAY"}</span>
        </article>

        <section
          className={styles.pocketShell}
          aria-label={t("student_spp_total_to_pay")}
        >
          <div className={styles.pocket}>
            <svg
              className={styles.lip}
              viewBox="0 0 390 52"
              preserveAspectRatio="none"
              aria-hidden
            >
              <defs>
                <filter
                  id={`${lipId}-soft`}
                  x="-5%"
                  y="-120%"
                  width="110%"
                  height="340%"
                >
                  <feGaussianBlur stdDeviation="0.6" />
                </filter>
                <filter
                  id={`${lipId}-deep`}
                  x="-5%"
                  y="-120%"
                  width="110%"
                  height="340%"
                >
                  <feGaussianBlur stdDeviation="2.8" />
                </filter>
              </defs>

              {/* Bayangan kartu yang masuk ke dalam saku. */}
              <path
                d={lipCurve(3.2)}
                fill="none"
                stroke="rgba(8, 24, 80, 0.5)"
                strokeWidth="9"
                strokeLinecap="round"
                filter={`url(#${lipId}-deep)`}
              />
              {/* Punggung lipatan yang memantulkan cahaya, dibuat kabur agar bukan garis tempel. */}
              <path
                d={lipCurve(1.1)}
                fill="none"
                stroke="rgba(233, 243, 255, 0.62)"
                strokeWidth="1.4"
                strokeLinecap="round"
                filter={`url(#${lipId}-soft)`}
              />
              {/* Permukaan kulit yang melandai kembali di bawah lipatan. */}
              <path
                d={lipCurve(6.8)}
                fill="none"
                stroke="rgba(255, 255, 255, 0.11)"
                strokeWidth="6"
                strokeLinecap="round"
                filter={`url(#${lipId}-deep)`}
              />
              <path
                d={lipCurve(9)}
                fill="none"
                stroke="rgba(10, 27, 88, 0.28)"
                strokeWidth="3.2"
                strokeLinecap="round"
                filter={`url(#${lipId}-soft)`}
              />
              <path
                d={lipCurve(9)}
                fill="none"
                stroke="rgba(184, 208, 255, 0.62)"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeDasharray="1.7 4.1"
              />
            </svg>

            <svg
              className={styles.hem}
              viewBox="0 0 390 40"
              preserveAspectRatio="none"
              aria-hidden
            >
              <path
                d={HEM_SEAM}
                fill="none"
                stroke="rgba(9, 26, 84, 0.26)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d={HEM_SEAM}
                fill="none"
                stroke="rgba(176, 201, 255, 0.55)"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeDasharray="1.7 4.1"
              />
            </svg>

            <div className={styles.meta}>
              <span className={styles.label}>
                {t("student_spp_wallet_label")}
              </span>
              {dueLabel ? (
                <span className={styles.dueBlock}>
                  <span className={styles.dueLabel}>
                    {t("student_spp_due_label")}
                  </span>
                  <span className={styles.due}>
                    <CalendarDays className="h-3.5 w-3.5" />
                    {dueLabel}
                  </span>
                </span>
              ) : null}
            </div>

            <p className={styles.amount}>{formatIdr(animatedAmount)}</p>

            <div className={styles.actions}>
              <button
                type="button"
                className={styles.pill}
                onClick={() => setInvoiceOpen(true)}
              >
                <FileText className="h-4 w-4" />
                <span className="truncate">
                  {t("student_spp_view_invoice")}
                </span>
              </button>
              <button
                type="button"
                className={styles.iconBtn}
                onClick={copyInvoice}
                disabled={!bill.invoice_number}
                aria-label={t("student_spp_copy_invoice")}
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </div>

      <div className="space-y-3">
        <span className="block px-1 text-[13px] font-medium text-slate-500">
          {t("student_spp_choose_method")}
        </span>

        <div className="rounded-[28px] bg-white p-2 shadow-[0_12px_40px_rgba(15,23,42,0.05)]">
          {methods.map((method) => {
            const isSelected =
              selectedChannel === method.id ||
              selectedChannel === method.kind ||
              selected?.paymentMethodId === method.paymentMethodId;
            const Icon =
              METHOD_ICONS[method.kind] ?? METHOD_ICONS[method.id] ?? Landmark;
            const name = lang === "en" ? method.nameEn : method.nameId;

            return (
              <button
                key={method.paymentMethodId}
                type="button"
                onClick={() => onSelectChannel(method.id)}
                aria-pressed={isSelected}
                className={`flex w-full cursor-pointer items-center gap-3.5 rounded-[22px] px-3.5 py-3.5 text-left transition-colors ${
                  isSelected
                    ? "bg-slate-50"
                    : "bg-transparent hover:bg-slate-50/80"
                }`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-slate-900">
                    {name}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-slate-400">
                    {lang === "en"
                      ? method.descriptionEn
                      : method.descriptionId}
                  </span>
                </span>
                <span
                  className={`flex size-5.5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    isSelected
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  {isSelected ? <Check className="h-3 w-3 stroke-3" /> : null}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={onSubmit}
        disabled={isSubmitting || amount <= 0 || !selected?.paymentMethodId}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0b1220] py-4 text-sm font-semibold text-white shadow-[0_12px_24px_rgba(15,23,42,0.18)] transition-all hover:bg-slate-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
      >
        <span>
          {isSubmitting
            ? t("student_spp_toast_prepare_payment")
            : `${t("student_spp_continue_with")} ${
                selected
                  ? lang === "en"
                    ? selected.nameEn
                    : selected.nameId
                  : getPaymentChannelLabel(selectedChannel, lang)
              }`}
        </span>
        {!isSubmitting ? <ChevronRight className="h-4 w-4" /> : null}
      </button>

      <InvoiceSheet
        bill={bill}
        methodLabel={
          selected
            ? lang === "en"
              ? selected.nameEn
              : selected.nameId
            : getPaymentChannelLabel(selectedChannel, lang)
        }
        open={invoiceOpen}
        onClose={() => setInvoiceOpen(false)}
      />
    </div>
  );
}
