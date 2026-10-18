"use client";

import React from "react";
import {
  Camera,
  CheckCircle2,
  Clock,
  MapPin,
  AlertCircle,
  Loader2,
  LogOut,
  Calendar,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { CoachSessionItem, EmployeeTodayAttendanceData } from "@/lib/api/coach/coach-checkin.types";
import { formatSessionTitle } from "@/lib/api/coach/coach-checkin.utils";
import { getLocalizedText } from "@/lib/api/home/home.catalog";

interface AbsenActionCardProps {
  isEmployee: boolean;
  isLoadingSessions: boolean;
  isCheckedIn: boolean;
  isCheckedOut: boolean;
  activeSession: CoachSessionItem | null;
  todaySessions: CoachSessionItem[];
  onSelectSessionId: (id: string) => void;
  employeeTodayData: EmployeeTodayAttendanceData | null;
  formattedDate: string;
  selectedDateStr: string;
  formattedSelectedDate: string;
  isDateToday: boolean;
  isDatePast: boolean;
  isDateFuture: boolean;
  canDoAttendance: boolean;
  restrictionReason: string | null;
  onResetToToday: () => void;
  onStartAttendance: () => void;
  onSelfieCheckOut: () => void;
}

export function AbsenActionCard({
  isEmployee,
  isLoadingSessions,
  isCheckedIn,
  isCheckedOut,
  activeSession,
  todaySessions,
  onSelectSessionId,
  employeeTodayData,
  formattedDate,
  selectedDateStr,
  formattedSelectedDate,
  isDateToday,
  isDatePast,
  isDateFuture,
  canDoAttendance,
  restrictionReason,
  onResetToToday,
  onStartAttendance,
  onSelfieCheckOut,
}: AbsenActionCardProps) {
  const { t } = useTranslation();

  return (
    <div className="bg-white rounded-[28px] p-6 shadow-[0_8px_30px_rgba(0,0,0,0.06)] border border-slate-100 flex flex-col items-center text-center relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-br from-rose-50/50 to-white opacity-50" />

      {/* Date Context Indicator Banner */}
      {!isDateToday && (
        <div className="relative z-10 w-full mb-3 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between text-left">
          <div className="flex items-center space-x-2 text-xs font-bold text-amber-900 truncate">
            <Calendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="truncate">{formattedSelectedDate}</span>
          </div>
          <button
            type="button"
            onClick={onResetToToday}
            className="text-[10px] font-bold text-[#C91D2E] bg-white hover:bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200 shrink-0 flex items-center space-x-1 cursor-pointer transition-all active:scale-95"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>Hari Ini</span>
          </button>
        </div>
      )}

      {/* Status Header */}
      <div className="relative z-10 w-full flex justify-between items-center mb-4 px-2">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">
          {isDateToday ? t("coach_attendance_status_today") || "Status Hari Ini" : "Status Tanggal Terpilih"}
        </span>
        {isCheckedOut ? (
          <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-3 py-1 rounded-full border border-emerald-200 flex items-center shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            Selesai Check-Out
          </span>
        ) : isCheckedIn ? (
          <span className="bg-emerald-50 text-emerald-600 text-[10px] font-bold px-3 py-1 rounded-full border border-emerald-200 flex items-center shadow-xs">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" />
            Sudah Check-In
          </span>
        ) : (
          <span className="bg-rose-50 text-rose-500 text-[10px] font-bold px-3 py-1 rounded-full border border-rose-100 flex items-center shadow-xs">
            <span className="w-1.5 h-1.5 bg-rose-500 rounded-full animate-pulse mr-1.5" />
            {t("coach_attendance_not_checked_in") || "Belum Absen"}
          </span>
        )}
      </div>

      {/* Selected Session Info if available */}
      {isLoadingSessions ? (
        <div className="relative z-10 w-full mb-4 py-2 flex items-center justify-center space-x-2 text-xs text-slate-400">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C91D2E]" />
          <span>Memuat sesi jadwal...</span>
        </div>
      ) : isEmployee ? (
        <div className="relative z-10 w-full mb-5 p-3.5 rounded-2xl bg-slate-50/90 border border-slate-100 text-left">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-[#C91D2E] bg-rose-100/70 px-2 py-0.5 rounded-md">
              Presensi Kerja Pegawai
            </span>
            <span className="text-[11px] font-semibold text-slate-600 flex items-center">
              <Clock className="w-3 h-3 mr-1 text-slate-400" />
              {(() => {
                const inTime = employeeTodayData?.check_in_at || employeeTodayData?.checked_in_at;
                const outTime = employeeTodayData?.check_out_at || employeeTodayData?.checked_out_at;
                if (!inTime) return "08:00 - 17:00";
                const inStr = inTime.length >= 16 ? inTime.slice(11, 16) : inTime.slice(0, 5);
                const outStr = outTime ? (outTime.length >= 16 ? outTime.slice(11, 16) : outTime.slice(0, 5)) : "Sekarang";
                return `${inStr} - ${outStr}`;
              })()}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center truncate max-w-[220px]">
              <MapPin className="w-3.5 h-3.5 mr-1 text-rose-500 shrink-0" />
              <span className="truncate">Kantor Liga TopSkor</span>
            </span>
            <span className="text-[10px] text-slate-400 font-medium">
              {isDateToday ? formattedDate.split(",")[0] : formattedSelectedDate.split(",")[0]}
            </span>
          </div>
        </div>
      ) : activeSession ? (
        <div className="relative z-10 w-full mb-5 p-3.5 rounded-2xl bg-slate-50/90 border border-slate-100 text-left">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-[#C91D2E] bg-rose-100/70 px-2 py-0.5 rounded-md line-clamp-1">
              {formatSessionTitle(activeSession)}
            </span>
            {activeSession.start_time && (
              <span className="text-[11px] font-semibold text-slate-600 flex items-center shrink-0 ml-2">
                <Clock className="w-3 h-3 mr-1 text-slate-400" />
                {activeSession.start_time.slice(0, 5)} - {activeSession.end_time?.slice(0, 5) || "Selesai"}
              </span>
            )}
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center truncate max-w-[200px]">
              <MapPin className="w-3.5 h-3.5 mr-1 text-rose-500 shrink-0" />
              <span className="truncate">{getLocalizedText(activeSession.location) || "Lapangan Akademi"}</span>
            </span>
            {activeSession.session_date && (
              <span className="text-[10px] text-slate-400">
                {new Date(activeSession.session_date).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                })}
              </span>
            )}
          </div>

          {/* Jika pelatih memiliki beberapa sesi pada tanggal ini, sediakan selector */}
          {todaySessions.length > 1 && (
            <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center space-x-1.5 overflow-x-auto">
              <span className="text-[10px] font-bold text-slate-400 uppercase mr-1 shrink-0">Pilih Sesi:</span>
              {todaySessions.map((s: any) => (
                <button
                  key={s.id}
                  onClick={() => onSelectSessionId(String(s.id))}
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-lg border transition-all shrink-0 cursor-pointer truncate max-w-[140px] ${
                    String(activeSession?.id) === String(s.id)
                      ? "bg-[#C91D2E] text-white border-[#9B1422] shadow-xs"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {formatSessionTitle(s)}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="relative z-10 w-full mb-5 p-3.5 rounded-2xl bg-slate-50/90 border border-slate-100 text-left">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-[#C91D2E] bg-rose-100/70 px-2 py-0.5 rounded-md line-clamp-1">
              {isEmployee ? "Presensi Kerja Pegawai" : "Presensi Latihan Pelatih"}
            </span>
            <span className="text-[11px] font-semibold text-slate-600 flex items-center shrink-0 ml-2">
              <Clock className="w-3 h-3 mr-1 text-slate-400" />
              08:00 - Selesai
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center truncate max-w-[200px]">
              <MapPin className="w-3.5 h-3.5 mr-1 text-rose-500 shrink-0" />
              <span className="truncate">{isEmployee ? "Kantor Liga TopSkor" : "Lapangan Liga TopSkor"}</span>
            </span>
            <span className="text-[10px] text-slate-400 font-medium">
              {isDateToday ? formattedDate.split(",")[0] : formattedSelectedDate.split(",")[0]}
            </span>
          </div>
        </div>
      )}

      {/* Dynamic Card Illustration & Title */}
      <div className="relative z-10 mb-5">
        {isCheckedOut ? (
          <>
            <div className="w-20 h-20 bg-emerald-50 rounded-3xl flex items-center justify-center shadow-inner border border-emerald-100 mb-4 mx-auto">
              <CheckCircle2 className="w-10 h-10 text-emerald-600" />
            </div>
            <h2 className="text-lg font-black text-slate-800 mb-1">
              Presensi Selesai
            </h2>
            <p className="text-xs text-slate-500 px-4 leading-relaxed">
              {isEmployee
                ? `Anda telah menyelesaikan absensi masuk dan check-out untuk ${isDateToday ? "hari ini" : "tanggal " + formattedSelectedDate}.`
                : `Anda telah menyelesaikan absensi masuk dan check-out untuk sesi latihan ${isDateToday ? "hari ini" : "tanggal " + formattedSelectedDate}.`}
            </p>
          </>
        ) : isCheckedIn ? (
          <>
            <div className="w-20 h-20 bg-rose-50 rounded-3xl flex items-center justify-center shadow-inner border border-rose-100 mb-4 mx-auto">
              <LogOut className="w-10 h-10 text-rose-500" />
            </div>
            <h2 className="text-lg font-black text-slate-800 mb-1">
              {t("coach_attendance_close") || "Tutup Absensi"}
            </h2>
            <p className="text-xs text-slate-500 px-4 leading-relaxed">
              {isEmployee
                ? "Absensi masuk Anda telah tercatat. Silakan ambil foto selfie untuk menutup presensi setelah jam kerja selesai."
                : "Absensi masuk Anda telah tercatat. Silakan ambil foto selfie untuk menutup presensi setelah sesi latihan selesai."}
            </p>
          </>
        ) : (
          <>
            <div className="w-20 h-20 bg-rose-50 rounded-3xl flex items-center justify-center shadow-inner border border-rose-100 mb-4 rotate-3 group-hover:rotate-0 transition-transform duration-300 mx-auto">
              <Camera className="w-10 h-10 text-[#C91D2E]" />
            </div>
            <h2 className="text-lg font-black text-slate-800 mb-1">
              {t("coach_attendance_selfie") || "Selfie Kehadiran"}
            </h2>
            <p className="text-xs text-slate-500 px-4 leading-relaxed">
              {t("coach_attendance_location_note") || "Presensi memvalidasi foto selfie wajah dan koordinat lokasi Anda."}
            </p>
          </>
        )}
      </div>

      {/* Action Buttons & Validations */}
      {isCheckedOut ? (
        <div className="relative z-10 w-full py-3.5 rounded-2xl bg-slate-100 border border-slate-200 text-slate-600 font-bold flex items-center justify-center space-x-2 shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <span>{isEmployee ? "Presensi Telah Selesai Ditutup" : "Sesi Latihan Telah Selesai Ditutup"}</span>
        </div>
      ) : !canDoAttendance ? (
        <div className="relative z-10 w-full p-4 rounded-2xl bg-slate-100/90 border border-slate-200/80 text-center">
          <div className="flex items-center justify-center space-x-1.5 text-amber-700 font-bold text-xs mb-1">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Tidak Dapat Melakukan Absensi</span>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            {restrictionReason || "Absensi hanya dapat dilakukan pada jadwal sesi/hari kerja aktif."}
          </p>
          {!isDateToday && (
            <button
              type="button"
              onClick={onResetToToday}
              className="mt-2.5 px-3 py-1.5 bg-[#C91D2E] hover:bg-[#b01826] text-white text-xs font-bold rounded-xl active:scale-95 transition-all cursor-pointer shadow-xs inline-flex items-center space-x-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Kembali ke Jadwal Hari Ini</span>
            </button>
          )}
        </div>
      ) : isCheckedIn ? (
        <div className="relative z-10 w-full space-y-2.5">
          <button
            type="button"
            onClick={onSelfieCheckOut}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-rose-600 via-red-600 to-amber-600 hover:from-rose-700 hover:to-red-700 text-white font-bold shadow-[0_4px_15px_rgba(225,29,72,0.3)] hover:shadow-[0_6px_20px_rgba(225,29,72,0.4)] active:scale-[0.98] transition-all flex items-center justify-center space-x-2 cursor-pointer"
          >
            <Camera className="w-5 h-5" />
            <span>Ambil Foto Selfie & Tutup Absensi</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onStartAttendance}
          className="relative z-10 w-full py-4 rounded-2xl bg-gradient-to-r from-[#C91D2E] to-[#9B1422] hover:from-[#b01826] hover:to-[#80101b] text-white font-bold shadow-[0_4px_15px_rgba(201,29,46,0.3)] hover:shadow-[0_6px_20px_rgba(201,29,46,0.4)] active:scale-[0.98] transition-all flex items-center justify-center space-x-2 cursor-pointer"
        >
          <Camera className="w-5 h-5" />
          <span>{t("coach_attendance_start") || "Ambil Foto & Presensi Sekarang"}</span>
        </button>
      )}
    </div>
  );
}
