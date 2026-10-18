"use client";

import React from "react";
import { toast } from "sonner";
import { useTranslation } from "@/store/i18n-store";
import type { Student, AttendanceStatus } from "@/lib/api/coach/coach-attendance.types";
import { STATUS_CONFIG } from "@/lib/api/coach/coach-attendance.types";

interface AttendanceStudentCardProps {
  student: Student;
  currentStatus?: AttendanceStatus;
  isSessionClosed: boolean;
  isSessionOpened: boolean;
  isCoachAttended?: boolean;
  onSetStatus: (studentId: string, status: AttendanceStatus) => void;
}

export function AttendanceStudentCard({
  student,
  currentStatus,
  isSessionClosed,
  isSessionOpened,
  isCoachAttended = true,
  onSetStatus,
}: AttendanceStudentCardProps) {
  const { t } = useTranslation();
  const activeStatusBadge = STATUS_CONFIG.find((c) => c.status === currentStatus);
  const isLocked = !isCoachAttended || !isSessionOpened || isSessionClosed;

  const handleNotifyLocked = () => {
    if (!isCoachAttended) {
      toast.warning("Wajib Absen Masuk", {
        description: "Silakan absen masuk terlebih dahulu sebelum mengisi absensi siswa.",
      });
    } else if (!isSessionOpened) {
      toast.warning("Sesi Belum Dibuka", {
        description: "Buka sesi latihan terlebih dahulu.",
      });
    } else if (isSessionClosed) {
      toast.error("Sesi telah selesai atau ditutup. Absensi tidak dapat diubah.");
    }
  };

  return (
    <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs transition-all hover:border-slate-300">
      <div className="flex items-center justify-between mb-3.5">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 font-bold flex items-center justify-center border border-blue-100 flex-shrink-0">
            {student.jerseyNumber ? `#${student.jerseyNumber}` : student.name.charAt(0)}
          </div>
          <div>
            <h3 className="text-[13px] font-bold text-slate-800 leading-tight">{student.name}</h3>
            <div className="flex items-center space-x-2 mt-0.5">
              <span className="text-[10px] text-slate-500 font-medium">NISN: {student.nisn}</span>
              {student.position && (
                <span className="text-[9px] font-semibold bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                  {student.position}
                </span>
              )}
            </div>
          </div>
        </div>

        {activeStatusBadge && (
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${activeStatusBadge.badge}`}>
            {currentStatus}
          </span>
        )}
      </div>

      {/* Status Segmented Control */}
      <div
        onClick={() => {
          if (isLocked) handleNotifyLocked();
        }}
        className={`flex items-center space-x-2 bg-slate-50 p-1.5 rounded-xl border border-slate-100/50 transition-opacity ${
          isLocked ? "opacity-60 cursor-not-allowed" : ""
        }`}
      >
        {STATUS_CONFIG.map(({ status, labelKey, defaultLabel, icon: Icon, activeBg, activeColor }) => {
          const isActive = currentStatus === status;
          return (
            <button
              key={status}
              type="button"
              disabled={isLocked}
              onClick={(e) => {
                e.stopPropagation();
                if (isLocked) {
                  handleNotifyLocked();
                  return;
                }
                onSetStatus(student.id, status);
              }}
              className={`flex-1 flex flex-col items-center justify-center py-2 rounded-lg transition-all ${
                isLocked ? "cursor-not-allowed" : "cursor-pointer"
              } ${isActive ? activeBg : "text-slate-500 hover:bg-slate-200/50"}`}
            >
              <Icon className={`w-4 h-4 mb-1 ${isActive ? activeColor : ""}`} />
              <span className="text-[9px] font-bold tracking-wide uppercase">
                {t(labelKey) || defaultLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
