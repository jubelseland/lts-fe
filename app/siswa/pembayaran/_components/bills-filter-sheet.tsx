"use client";

import { SlidersHorizontal } from "lucide-react";
import { DateRangePicker } from "@/components/ui/date-picker";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useTranslation } from "@/store/i18n-store";
import type { PaymentTab } from "../_utils";
import {
  EMPTY_PAYMENT_FILTER,
  type DuePreset,
  type PaymentListFilter,
} from "../_utils/filter-payments";

interface BillsFilterSheetProps {
  open: boolean;
  tab: PaymentTab;
  filter: PaymentListFilter;
  billTypes: Array<{ id: string; name: string }>;
  onChange: (filter: PaymentListFilter) => void;
  onClose: () => void;
}

const DUE_PRESETS: DuePreset[] = ["all", "week", "overdue"];

export function BillsFilterSheet({
  open,
  tab,
  filter,
  billTypes,
  onChange,
  onClose,
}: BillsFilterSheetProps) {
  const { t } = useTranslation();
  const isBillsTab = tab === "tagihan";

  const dueLabels: Record<DuePreset, string> = {
    all: t("student_spp_filter_due_all"),
    week: t("student_spp_filter_due_week"),
    overdue: t("student_spp_overdue"),
  };

  return (
    <BottomSheet open={open} onClose={onClose} labelledBy="bills-filter-title">
      <div className="space-y-5 pb-2">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            {t("student_spp_filter_kicker")}
          </p>
          <h2
            id="bills-filter-title"
            className="mt-1 text-base font-bold text-slate-900"
          >
            {t("student_spp_filter_title")}
          </h2>
        </div>

        {isBillsTab ? (
          <section className="space-y-2">
            <p className="px-1 text-[12px] font-semibold text-slate-500">
              {t("student_spp_due_label")}
            </p>
            <div className="flex flex-wrap gap-2">
              {DUE_PRESETS.map((preset) => {
                const active = filter.duePreset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onChange({ ...filter, duePreset: preset })}
                    className={`rounded-full px-3.5 py-2 text-[12px] font-semibold transition-colors ${
                      active
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {dueLabels[preset]}
                  </button>
                );
              })}
            </div>
            <p className="px-1 text-[11px] text-slate-400">
              {t("student_spp_filter_due_hint")}
            </p>
          </section>
        ) : null}

        <section className="space-y-2">
          <p className="px-1 text-[12px] font-semibold text-slate-500">
            {t("student_spp_bill_type")}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onChange({ ...filter, billTypeId: "all" })}
              className={`rounded-full px-3.5 py-2 text-[12px] font-semibold transition-colors ${
                filter.billTypeId === "all"
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {t("student_spp_filter_type_all")}
            </button>
            {billTypes.map((type) => {
              const active = filter.billTypeId === type.id;
              return (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => onChange({ ...filter, billTypeId: type.id })}
                  className={`rounded-full px-3.5 py-2 text-[12px] font-semibold transition-colors ${
                    active
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {type.name}
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-2">
          <p className="px-1 text-[12px] font-semibold text-slate-500">
            {t("student_spp_filter_date_range")}
          </p>
          <DateRangePicker
            from={filter.dateFrom}
            to={filter.dateTo}
            placeholder={t("student_spp_filter_date_placeholder")}
            onChange={({ from, to }) =>
              onChange({ ...filter, dateFrom: from, dateTo: to })
            }
          />
        </section>

        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() => onChange(EMPTY_PAYMENT_FILTER)}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-100 py-3 text-sm font-semibold text-slate-700"
          >
            <SlidersHorizontal className="h-4 w-4" />
            {t("student_spp_filter_reset")}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex flex-1 items-center justify-center rounded-2xl bg-slate-900 py-3 text-sm font-semibold text-white"
          >
            {t("student_spp_filter_apply")}
          </button>
        </div>
      </div>
    </BottomSheet>
  );
}
