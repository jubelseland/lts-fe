"use client";

import { ArrowLeft, History, ReceiptText, SlidersHorizontal } from "lucide-react";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";
import { useTranslation } from "@/store/i18n-store";
import type { PaymentView } from "@/store/payment-ui-store";
import type { PaymentTab } from "../_utils";

interface PaymentHeaderProps {
  view: PaymentView;
  activeTab: PaymentTab;
  pendingCount: number;
  historyCount: number;
  filterActive?: boolean;
  qrisCheckoutActive?: boolean;
  onBack: () => void;
  onTabChange: (tab: PaymentTab) => void;
  onOpenFilter?: () => void;
}

export function PaymentHeader({
  view,
  activeTab,
  pendingCount,
  historyCount,
  filterActive = false,
  qrisCheckoutActive = false,
  onBack,
  onTabChange,
  onOpenFilter,
}: PaymentHeaderProps) {
  const { t } = useTranslation();

  return (
    <div
      className={`sticky top-0 z-30 px-5 pt-7 pb-4 transition-all ${
        view === "list"
          ? "border-b border-slate-100 bg-white shadow-xs"
          : view === "success"
            ? "border-b border-transparent bg-white"
            : "border-b border-transparent bg-[#f3f6fb]"
      }`}
    >
      <div className={`flex items-center space-x-3.5 ${view === "list" ? "mb-4" : ""}`}>
        <button
          type="button"
          onClick={onBack}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-700 shadow-xs transition-all hover:bg-slate-200 active:scale-95"
          aria-label="Kembali"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            {view === "list" && t("student_spp_title_list")}
            {view === "checkout" && (qrisCheckoutActive ? t("student_spp_title_qris") : t("student_spp_title_checkout"))}
            {view === "instruction" && t("student_spp_title_instruction")}
            {view === "success" && t("student_spp_title_success")}
          </h1>
        </div>
      </div>

      {view !== "list" && (
        <div className="mt-4 flex gap-2 px-1" aria-hidden>
          <span className="h-[3px] flex-1 rounded-full bg-slate-900" />
          <span
            className={`h-[3px] flex-1 rounded-full ${
              qrisCheckoutActive || view === "instruction" || view === "success" ? "bg-slate-900" : "bg-slate-200"
            }`}
          />
          <span
            className={`h-[3px] flex-1 rounded-full ${view === "success" ? "bg-slate-900" : "bg-slate-200"}`}
          />
        </div>
      )}

      {view === "list" && (
        <div className="flex items-center gap-2">
          <SegmentedTabs
            value={activeTab}
            onValueChange={onTabChange}
            aria-label={t("student_spp_title_list")}
            className="min-w-0 flex-1 rounded-2xl"
            trackClassName="bg-slate-100/90 shadow-inner"
            indicatorClassName="rounded-xl"
            itemClassName="py-2.5 text-xs sm:text-sm"
            iconClassName="size-4"
            items={[
              {
                value: "tagihan",
                label: `${t("student_spp_tab_pending")} (${pendingCount})`,
                icon: ReceiptText,
              },
              {
                value: "riwayat",
                label: `${t("student_spp_tab_history")} (${historyCount})`,
                icon: History,
              },
            ]}
          />
          <button
            type="button"
            onClick={onOpenFilter}
            aria-label={t("student_spp_filter_title")}
            aria-pressed={filterActive}
            className={`relative flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl transition-colors ${
              filterActive
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {filterActive ? (
              <span className="absolute top-2 right-2 size-1.5 rounded-full bg-sky-400" />
            ) : null}
          </button>
        </div>
      )}
    </div>
  );
}
