"use client";

import { Award, Calendar } from "lucide-react";
import { usePathname } from "next/navigation";
import { useTranslation } from "@/store/i18n-store";
import { useCountUp } from "../_utils/use-count-up";
import styles from "./dashboard-summary.module.css";

const COMPACT_CURRENCY_THRESHOLD = 1_000_000;
const currencyFormatter = new Intl.NumberFormat("id-ID");
const compactCurrencyFormatter = new Intl.NumberFormat("id-ID", {
  notation: "compact",
  compactDisplay: "short",
  maximumFractionDigits: 2,
});

interface DashboardSummaryProps {
  attendancePercentage: string;
  paymentTotal: number | null;
  activeBills: number | null;
  onOpenAttendance: () => void;
  onOpenPayments: () => void;
}

const formatFullCurrency = (value: number) =>
  `Rp ${currencyFormatter.format(value)}`;

const formatCurrency = (value: number) => {
  if (value < COMPACT_CURRENCY_THRESHOLD) return formatFullCurrency(value);
  return `Rp ${compactCurrencyFormatter.format(value)}`;
};

export function DashboardSummary({
  attendancePercentage,
  paymentTotal,
  activeBills,
  onOpenAttendance,
  onOpenPayments,
}: DashboardSummaryProps) {
  const pathname = usePathname();
  const { t } = useTranslation();
  const parsedAttendance = Number.parseFloat(attendancePercentage);
  const hasAttendanceValue = Number.isFinite(parsedAttendance);
  const attendanceProgress = hasAttendanceValue
    ? Math.max(0, Math.min(100, parsedAttendance))
    : 0;
  const animatedAttendance = useCountUp(attendanceProgress, undefined, pathname);
  const hasPaymentValue =
    paymentTotal !== null && Number.isFinite(paymentTotal);
  const animatedPayment = useCountUp(
    hasPaymentValue ? paymentTotal : 0,
    undefined,
    pathname,
  );
  const attendanceLabel = hasAttendanceValue
    ? `${animatedAttendance}%`
    : attendancePercentage;
  const paymentLabel = hasPaymentValue ? formatCurrency(animatedPayment) : "—";

  return (
    <section
      className="relative z-20 -mt-10 mb-5 px-5"
      aria-label="Ringkasan siswa"
    >
      <div className="w-full rounded-[20px] border border-[#E4E4E7] bg-white px-4 py-3.5 shadow-[0_4px_16px_rgba(24,24,27,0.04)]">
        <div className="grid grid-cols-2 divide-x divide-[#E4E4E7]">
          <button
            type="button"
            onClick={onOpenAttendance}
            className="group min-w-0 pr-3.5 text-left transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8102E]/30 focus-visible:ring-inset"
          >
            <span className="block truncate text-[11px] font-medium leading-tight text-[#71717A] group-hover:text-[#27272A] transition-colors">
              {t("dash_attendance")}
            </span>

            <span className="mt-1.5 flex items-center gap-2 text-[#27272A]">
              <div className="flex size-7.5 shrink-0 items-center justify-center rounded-lg bg-[#FCE7EA] text-[#C8102E]">
                <Award
                  className="size-4.5"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
              </div>
              <span className="whitespace-nowrap text-[clamp(1.5rem,6.5vw,1.9rem)] font-bold leading-none tracking-[-0.05em] tabular-nums">
                {attendanceLabel}
              </span>
            </span>

            <span className="mt-3 flex items-center gap-2">
              <span className="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[#F4F4F5]">
                <progress
                  value={attendanceProgress}
                  max={100}
                  aria-label={`${t("dash_attendance")} ${attendanceLabel}`}
                  className="block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-[#F4F4F5] [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-[#16A34A] [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-[#16A34A]"
                />
                {hasAttendanceValue && attendanceProgress > 0 && (
                  <span
                    className={`${styles.progressShimmer} pointer-events-none absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-transparent via-white/75 to-transparent`}
                    aria-hidden="true"
                  />
                )}
              </span>
              <span className="shrink-0 text-[10px] font-semibold text-[#16A34A]">
                Bulan ini
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenPayments}
            className="group min-w-0 pl-3.5 text-left transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8102E]/30 focus-visible:ring-inset"
          >
            <span className="block truncate text-[11px] font-medium leading-tight text-[#71717A] group-hover:text-[#27272A] transition-colors">
              {t("dash_spp_arrears")}
            </span>

            <span className="mt-1.5 flex items-center gap-2 text-[#27272A]">
              <div className="flex size-7.5 shrink-0 items-center justify-center rounded-lg bg-[#FCE7EA] text-[#C8102E]">
                <Calendar
                  className="size-4.5"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
              </div>
              <span className="whitespace-nowrap text-[clamp(1.2rem,5vw,1.6rem)] font-bold leading-none tracking-[-0.05em] tabular-nums">
                {paymentLabel}
              </span>
            </span>

            <span
              className="mt-3 flex items-center gap-1.5 text-[10px] font-semibold text-[#D97706]"
              aria-label={
                activeBills === null
                  ? "Data tagihan belum tersedia"
                  : `${activeBills} tagihan aktif`
              }
            >
              <span
                className="size-1.5 shrink-0 rounded-full bg-[#D97706]"
                aria-hidden="true"
              />
              <span className="truncate">
                {activeBills === null ? "—" : activeBills}{" "}
                {t("dash_active_bills")}
              </span>
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
