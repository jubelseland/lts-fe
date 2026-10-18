"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function SearchBar({
  value,
  onChange,
  onFilterClick,
  placeholder,
  filterActive = false,
}: {
  value: string;
  onChange: (v: string) => void;
  onFilterClick?: () => void;
  placeholder?: string;
  filterActive?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex-1 relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-slate-400" />
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder ?? "Cari jersey, sepatu, aksesoris..."}
          className="w-full h-11 rounded-full bg-white border border-slate-200 pl-10 pr-10 text-[13.5px] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-[#4f46e5] shadow-sm"
        />
        {value && (
          <button
            onClick={() => onChange("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 hover:bg-slate-200"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      <button
        onClick={onFilterClick}
        className={cn(
          "relative w-11 h-11 rounded-full border flex items-center justify-center shadow-sm active:scale-95 transition shrink-0",
          filterActive
            ? "bg-[#4f46e5] border-[#4f46e5] text-white hover:bg-[#4338ca]"
            : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50",
        )}
        aria-label="filter"
        aria-pressed={filterActive}
      >
        <SlidersHorizontal className="w-[18px] h-[18px]" />
        {filterActive && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-amber-300 border border-white" />
        )}
      </button>
    </div>
  );
}
