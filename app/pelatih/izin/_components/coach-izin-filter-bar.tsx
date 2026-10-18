"use client";

import React from "react";
import { Search } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslation } from "@/store/i18n-store";
import type { IzinStatus, ViewScope } from "../_utils";

interface CoachIzinFilterBarProps {
  viewScope: ViewScope;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  activeTab: "semua" | IzinStatus;
  onActiveTabChange: (tab: "semua" | IzinStatus) => void;
}

export function CoachIzinFilterBar({
  viewScope,
  searchQuery,
  onSearchQueryChange,
  activeTab,
  onActiveTabChange,
}: CoachIzinFilterBarProps) {
  const { t } = useTranslation();

  return (
    <>
      {/* SEARCH BAR */}
      <div className="px-5 mb-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder={
              viewScope === "pegawai"
                ? "Cari jenis cuti atau alasan permohonan..."
                : "Cari nama siswa, kelompok usia, atau alasan..."
            }
            className="w-full pl-10 pr-8 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-medium text-slate-700 placeholder-slate-400 shadow-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchQueryChange("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* TABS & FILTER WITH SLIDING ANIMATION */}
      <div className="px-5 mb-4">
        <div className="bg-slate-200/60 p-1.5 rounded-2xl flex items-center justify-between relative">
          {(["semua", "pending", "disetujui", "ditolak"] as const).map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => onActiveTabChange(tab)}
                className={`relative flex-1 py-2 rounded-xl text-[11px] font-bold transition-colors duration-200 cursor-pointer capitalize z-10 text-center ${
                  isActive
                    ? "text-blue-700"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="coach-izin-tab-indicator"
                    className="absolute inset-0 bg-white rounded-xl shadow-xs border border-slate-100/80 -z-10"
                    transition={{
                      type: "spring",
                      stiffness: 480,
                      damping: 34,
                    }}
                  />
                )}
                <span className="relative z-10 truncate block">
                  {t(
                    `leave_tab_${
                      tab === "semua"
                        ? "all"
                        : tab === "disetujui"
                        ? "approved"
                        : tab === "ditolak"
                        ? "rejected"
                        : tab
                    }`
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
