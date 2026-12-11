"use client";

import { Award, Calendar, Lock } from "lucide-react";
import { usePathname } from "next/navigation";
import { useTranslation } from "@/store/i18n-store";
import { useSubscription } from "@/lib/subscription/use-subscription";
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
  const { subscription, has, canOpen } = useSubscription();
  const showAttendance = canOpen("/siswa/absensi");
  const attendanceLocked = Boolean(subscription?.locked) && has("training");
  const showPayments = canOpen("/siswa/pembayaran");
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

  const columns = Number(showAttendance || attendanceLocked) + Number(showPayments);
  if (columns === 0) return null;

  return (
    <section
      className="relative z-20 -mt-10 mb-5 px-5"
      aria-label="Ringkasan siswa"
    >
      <div className="w-full rounded-[20px] border border-slate-100 bg-white px-4 py-3.5 shadow-[0_8px_24px_rgba(15,23,42,0.07)]">
        <div
          className={`grid divide-x divide-slate-100 ${columns === 2 ? "grid-cols-2" : "grid-cols-1"}`}
        >
          {attendanceLocked && (
          <div className="min-w-0 pr-3">
            <span className="block truncate text-[11px] font-medium leading-tight text-slate-400">
              {t("dash_attendance")}
            </span>
            <span className="mt-1.5 flex items-center gap-2 text-slate-300">
              <Lock className="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span className="text-xl font-bold leading-none">{t("sub_locked_badge")}</span>
            </span>
            <span className="mt-3 block h-1.5 rounded-full bg-slate-100" />
          </div>
          )}

          {showAttendance && (
          <button
            type="button"
            onClick={onOpenAttendance}
            className="min-w-0 pr-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:ring-inset"
          >
            <span className="block truncate text-[11px] font-medium leading-tight text-slate-500">
              {t("dash_attendance")}
            </span>

            <span className="mt-1.5 flex items-center gap-2 text-slate-800">
              <Award
                className="size-5 shrink-0 text-brand-600"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap text-[clamp(1.65rem,7vw,2.1rem)] font-bold leading-none tracking-[-0.06em] tabular-nums">
                {attendanceLabel}
              </span>
            </span>

            <span className="mt-3 flex items-center gap-2">
              <span className="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100">
                <progress
                  value={attendanceProgress}
                  max={100}
                  aria-label={`${t("dash_attendance")} ${attendanceLabel}`}
                  className="block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-slate-100 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-emerald-500 [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-slate-100 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-emerald-500"
                />
                {hasAttendanceValue && attendanceProgress > 0 && (
                  <span
                    className={`${styles.progressShimmer} pointer-events-none absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-transparent via-white/75 to-transparent`}
                    aria-hidden="true"
                  />
                )}
              </span>
              <span className="shrink-0 text-[9px] font-semibold text-emerald-600">
                Bulan ini
              </span>
            </span>
          </button>
          )}

          {showPayments && (
          <button
            type="button"
            onClick={onOpenPayments}
            className="min-w-0 pl-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30 focus-visible:ring-inset"
          >
            <span className="block truncate text-[11px] font-medium leading-tight text-slate-500">
              {t("dash_spp_arrears")}
            </span>

            <span className="mt-1.5 flex items-center gap-2 text-slate-800">
              <Calendar
                className="size-5 shrink-0 text-brand-600"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap text-[clamp(1.25rem,5.5vw,1.7rem)] font-bold leading-none tracking-[-0.06em] tabular-nums">
                {paymentLabel}
              </span>
            </span>

            <span
              className="mt-3 flex items-center gap-1.5 text-[10px] font-semibold text-amber-600"
              aria-label={
                activeBills === null
                  ? "Data tagihan belum tersedia"
                  : `${activeBills} tagihan aktif`
              }
            >
              <span
                className="size-1.5 shrink-0 rounded-full bg-amber-500"
                aria-hidden="true"
              />
              <span className="truncate">
                {activeBills === null ? "—" : activeBills}{" "}
                {t("dash_active_bills")}
              </span>
            </span>
          </button>
          )}
        </div>
      </div>
    </section>
  );
}
