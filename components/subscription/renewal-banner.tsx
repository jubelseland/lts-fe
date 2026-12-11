"use client";

import { Clock } from "lucide-react";
import { renewalNotice } from "@/lib/subscription/rules";
import { useSubscription } from "@/lib/subscription/use-subscription";
import { useTranslation } from "@/store/i18n-store";

/** Pengingat "hampir habis" / "masa tenggang" di beranda, tanpa nominal apa pun. */
export function RenewalBanner({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  const { subscription } = useSubscription();
  const notice = renewalNotice(subscription);
  if (!notice) return null;

  const days = subscription?.days_left ?? 0;
  const message =
    notice === "grace"
      ? t("sub_grace")
      : days > 0
        ? t("sub_expiring").replace("{days}", String(days))
        : t("sub_expiring_today");

  return (
    <div
      role="status"
      className={`flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800 ${className}`}
    >
      <Clock className="size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
