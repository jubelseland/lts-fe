"use client";

import { BottomSheet } from "@/components/ui/bottom-sheet";

export function FilterSheet({
  open,
  onClose,
  title,
  resetLabel = "Reset",
  applyLabel = "Terapkan",
  onReset,
  onApply,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  resetLabel?: string;
  applyLabel?: string;
  onReset: () => void;
  onApply: () => void;
  children: React.ReactNode;
}) {
  const titleId = "filter-sheet-title";

  return (
    <BottomSheet open={open} onClose={onClose} labelledBy={titleId} showClose={false}>
      <div className="flex items-start justify-between gap-3 pr-1">
        <div>
          <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#4f46e5]">
            Filter
          </p>
          <h3 id={titleId} className="text-[18px] font-black text-slate-900 mt-0.5">
            {title}
          </h3>
        </div>
      </div>

      <div className="mt-5 space-y-5">{children}</div>

      <div className="mt-6 grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onReset}
          className="h-12 rounded-full bg-white border border-slate-200 text-slate-700 text-sm font-bold active:scale-[0.98] transition"
        >
          {resetLabel}
        </button>
        <button
          type="button"
          onClick={onApply}
          className="h-12 rounded-full bg-[#4f46e5] hover:bg-[#4338ca] text-white text-sm font-bold shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition"
        >
          {applyLabel}
        </button>
      </div>
    </BottomSheet>
  );
}
