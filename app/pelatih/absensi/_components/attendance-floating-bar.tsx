"use client";

import React from "react";
import { Check, Save } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";

interface AttendanceFloatingBarProps {
  totalStudents: number;
  attendedCount: number;
  isSaving: boolean;
  squadShortName: string;
  isSessionOpened?: boolean;
  isCoachAttended?: boolean;
  onSave: () => void;
}

export function AttendanceFloatingBar({
  totalStudents,
  attendedCount,
  isSaving,
  squadShortName,
  isSessionOpened = true,
  isCoachAttended = true,
  onSave,
}: AttendanceFloatingBarProps) {
  const { t } = useTranslation();
  const isAllAttended = totalStudents > 0 && attendedCount === totalStudents;
  const isDisabled = attendedCount === 0 || isSaving || !isSessionOpened || !isCoachAttended;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 flex justify-center pointer-events-none">
      <div className="w-full max-w-md pointer-events-auto">
        <div className="bg-white/80 backdrop-blur-xl border-t border-slate-200/60 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="mb-2.5 flex items-center space-x-3">
            <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${totalStudents > 0 ? (attendedCount / totalStudents) * 100 : 0}%`,
                  background: isAllAttended
                    ? "linear-gradient(90deg, #10b981, #059669)"
                    : "linear-gradient(90deg, #3b82f6, #1d4ed8)",
                }}
              />
            </div>
            <span className="text-[11px] font-bold text-slate-500 tabular-nums flex-shrink-0">
              {attendedCount}/{totalStudents}
            </span>
          </div>

          <button
            onClick={onSave}
            disabled={isDisabled}
            className={`w-full font-bold py-3.5 rounded-2xl transition-all flex items-center justify-center space-x-2.5 active:scale-[0.97] cursor-pointer ${
              isSaving
                ? "bg-blue-400 text-white cursor-wait"
                : !isCoachAttended || !isSessionOpened
                ? "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed shadow-none"
                : isAllAttended
                ? "bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-[0_6px_20px_rgba(16,185,129,0.35)]"
                : attendedCount > 0
                ? "bg-[#C91D2E] hover:bg-[#b01826] text-white shadow-[0_6px_20px_rgba(201,29,46,0.3)]"
                : "bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed shadow-none"
            }`}
          >
            {isSaving ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : isAllAttended ? (
              <Check className="w-5 h-5" />
            ) : (
              <Save className="w-5 h-5" />
            )}
            <span className="text-[14px]">
              {isSaving
                ? "Menyimpan Absensi..."
                : isAllAttended
                ? `Simpan Absensi (${squadShortName}) ✓`
                : `${t("coach_std_attendance_save_btn")} (${squadShortName})`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
