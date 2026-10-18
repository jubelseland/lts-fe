"use client";

import { Great_Vibes } from "next/font/google";
import { Wallet } from "lucide-react";
import { useSsbProfile } from "@/lib/api/home/use-home";
import { formatIdr } from "@/lib/api/payments/payments.catalog";
import { useTranslation } from "@/store/i18n-store";
import { useCountUp } from "../_utils/use-count-up";
import styles from "./bills-summary-card.module.css";

const signature = Great_Vibes({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

interface BillsSummaryCardProps {
  totalDue: number;
  activeCount: number;
  playKey?: string;
}

export function BillsSummaryCard({ totalDue, activeCount, playKey }: BillsSummaryCardProps) {
  const { t } = useTranslation();
  const { data: ssbProfile } = useSsbProfile();
  const rawTenantName = ssbProfile?.name?.trim() || "";
  const tenantName =
    !rawTenantName || rawTenantName.toLowerCase().includes("binna")
      ? "Liga TopSkor"
      : rawTenantName.replace(/\bSSB\b/g, "Akademi");
  const animatedTotal = useCountUp(totalDue, undefined, playKey);

  return (
    <div className={styles.card}>
      <div className={styles.foils} aria-hidden>
        <div className={styles.foil} data-layer="back">
          <span className={styles.stripe} />
        </div>
        <div className={styles.foil} data-layer="front">
          <span className={styles.chip} />
          <svg className={styles.nfc} viewBox="0 0 24 24" fill="none">
            <path d="M7 8.2c2.2 1.9 2.2 5.7 0 7.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M10.4 5.6c3.4 3 3.4 9.8 0 12.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M13.8 3.2c4.6 4 4.6 13.6 0 17.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <span className={styles.pan}>••••  ••••  ••••  8821</span>
          <span className={styles.expiry}>
            <span className={styles.metaLabel}>Valid thru</span>
            <span className={styles.metaValue}>09/28</span>
          </span>
          <span className={styles.signBand} />
          <span className={`${styles.sign} ${signature.className}`}>{tenantName}</span>
        </div>
      </div>

      <div className={styles.content}>
        <span className={styles.label}>{t("student_spp_total_to_pay")}</span>
        <p className={styles.amount}>{formatIdr(animatedTotal)}</p>
        <span className={styles.chipCount}>
          <Wallet className="h-3.5 w-3.5" aria-hidden />
          {activeCount} {t("student_spp_active_bills")}
        </span>
      </div>
    </div>
  );
}
