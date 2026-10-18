"use client";

import React from "react";

export function StatusLegend() {
  return (
    <div className="flex items-center justify-center flex-wrap gap-x-4 sm:gap-x-5 gap-y-2 text-xs font-medium text-slate-600 pt-3.5 mt-2 border-t border-slate-100">
      <div className="flex items-center space-x-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] shrink-0" />
        <span>Terjadwal</span>
      </div>
      <div className="flex items-center space-x-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B] shrink-0" />
        <span>Berlangsung</span>
      </div>
      <div className="flex items-center space-x-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] shrink-0" />
        <span>Selesai</span>
      </div>
      <div className="flex items-center space-x-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] shrink-0" />
        <span>Di Batalkan</span>
      </div>
    </div>
  );
}
