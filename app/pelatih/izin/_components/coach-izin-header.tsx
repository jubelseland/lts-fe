"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, RefreshCw, Plus, Briefcase } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslation } from "@/store/i18n-store";
import { useSwipeTabs } from "@/lib/hooks/use-swipe-tabs";
import type { ViewScope } from "../_utils";

interface CoachIzinHeaderProps {
  viewScope: ViewScope;
  onViewScopeChange: (scope: ViewScope) => void;
  onRefresh: () => void;
  isRefetching: boolean;
  onOpenCreateLeave: () => void;
  unreadStudentCount: number;
  unreadEmployeeCount: number;
}

const SCOPE_VALUES = ["siswa", "pegawai"] as const;

export function CoachIzinHeader({
  viewScope,
  onViewScopeChange,
  onRefresh,
  isRefetching,
  onOpenCreateLeave,
  unreadStudentCount,
  unreadEmployeeCount,
}: CoachIzinHeaderProps) {
  const router = useRouter();
  const { t } = useTranslation();

  const {
    swipeOffsetX,
    isSwiping,
    containerWidth,
    ...swipeHandlers
  } = useSwipeTabs<ViewScope>({
    value: viewScope,
    values: SCOPE_VALUES,
    onValueChange: onViewScopeChange,
  });

  return (
    <div className="relative bg-[#0D47A1] px-5 pt-[calc(var(--safe-top)+1rem)] pb-16 overflow-hidden shadow-md">
      <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />

      <div className="flex items-start justify-between relative z-10">
        <div className="flex items-start space-x-3 flex-1 min-w-0">
          <button
            onClick={() => router.push("/pelatih/dashboard")}
            className="w-10 h-10 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 flex items-center justify-center text-white transition-all shadow-sm cursor-pointer flex-shrink-0 mt-0.5"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-white tracking-tight leading-tight">
              {viewScope === "pegawai"
                ? "Cuti & Izin Pegawai"
                : t("coach_leave_management") || "Persetujuan Izin Siswa"}
            </h1>
            <p className="text-[11px] text-blue-200 font-medium mt-0.5 leading-snug">
              {viewScope === "pegawai"
                ? "Kelola & ajukan permohonan izin/cuti kerja Anda"
                : t("coach_leave_desc") || "Kelola permohonan izin & sakit siswa binaan"}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 flex-shrink-0 ml-3">
          {viewScope === "pegawai" && (
            <button
              type="button"
              onClick={onOpenCreateLeave}
              className="h-10 px-3.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center space-x-1.5 shadow-md shadow-emerald-900/20 active:scale-95 transition-all cursor-pointer border border-emerald-400/50"
            >
              <Plus className="w-4 h-4" />
              <span>Ajukan</span>
            </button>
          )}

          <button
            onClick={onRefresh}
            disabled={isRefetching}
            className="w-10 h-10 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 flex items-center justify-center text-white transition-all cursor-pointer active:scale-95 disabled:opacity-50"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${isRefetching ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* TOGGLE SCOPE PILL (IZIN SISWA VS CUTI PEGAWAI) DENGAN SWIPE TAB GESTURES */}
      <div className="relative z-10 mt-5 select-none" {...swipeHandlers}>
        <div className="border border-white/20 bg-sky-950/25 shadow-inner backdrop-blur-md rounded-2xl p-1 flex items-center justify-between relative touch-pan-y">
          {[
            {
              value: "siswa" as const,
              label: "Izin Siswa",
              badge: unreadStudentCount > 0 ? unreadStudentCount : undefined,
            },
            {
              value: "pegawai" as const,
              label: "Cuti Pegawai",
              icon: Briefcase,
              badge: unreadEmployeeCount > 0 ? unreadEmployeeCount : undefined,
            },
          ].map((item) => {
            const isActive = viewScope === item.value;
            const Icon = item.icon;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => onViewScopeChange(item.value)}
                className={`relative flex-1 py-2 rounded-xl text-xs font-bold transition-colors duration-200 cursor-pointer z-10 flex items-center justify-center gap-1.5 text-center ${
                  isActive ? "text-[#0D47A1]" : "text-white/80 hover:text-white"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="coach-izin-scope-indicator"
                    className="absolute inset-0 bg-white rounded-xl shadow-md -z-10"
                    transition={{
                      type: "spring",
                      stiffness: 480,
                      damping: 34,
                    }}
                  />
                )}
                {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
                <span>{item.label}</span>
                {item.badge && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold shrink-0 ${
                      isActive ? "bg-amber-500 text-white" : "bg-amber-400 text-slate-900"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
