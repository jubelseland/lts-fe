"use client";

import React from "react";
import { toast } from "sonner";
import { AlertCircle, CalendarDays, CheckCheck, Clock, Loader2, PlayCircle, RotateCcw, Users } from "lucide-react";
import { AttendanceStudentCard } from "./attendance-student-card";
import type { AttendanceStudentListProps } from "../_utils/types";

export function AttendanceStudentList({
  isLoading,
  isStaff,
  selectedSquadId,
  requestedSessionId,
  sessionId,
  todayFormatted,
  searchQuery,
  filteredStudents,
  currentAttendance,
  isSessionClosed,
  isCoachAttended,
  isSessionOpened,
  isOpeningSession,
  isMarkingAll,
  onOpenSession,
  onMarkAllPresent,
  onOpenClassModal,
  onCheckInCoach,
  onSetStatus,
}: AttendanceStudentListProps) {
  return (
    <div className="px-5 space-y-3">
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs animate-pulse"
            >
              <div className="flex items-center space-x-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-slate-100" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3.5 bg-slate-100 rounded w-1/3" />
                  <div className="h-2.5 bg-slate-100 rounded w-1/4" />
                </div>
              </div>
              <div className="h-10 bg-slate-100 rounded-xl" />
            </div>
          ))}
        </div>
      ) : isStaff && !selectedSquadId && !requestedSessionId ? (
        <div className="py-12 text-center bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3 border border-blue-100">
            <Users className="w-7 h-7" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">Pilih Kelas / Tim Terlebih Dahulu</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
            Silakan pilih kelompok usia atau tim di atas untuk menampilkan daftar siswa dan mengelola absensi.
          </p>
          <button
            type="button"
            onClick={onOpenClassModal}
            className="mt-4 px-4 py-2.5 bg-[#C91D2E] hover:bg-[#b01826] active:bg-[#9B1422] text-white rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer inline-flex items-center space-x-1.5"
          >
            <Users className="w-4 h-4" />
            <span>Pilih Kelas / Tim</span>
          </button>
        </div>
      ) : !sessionId ? (
        <div className="py-12 text-center bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-[#C91D2E] flex items-center justify-center mx-auto mb-3">
            <CalendarDays className="w-7 h-7" />
          </div>
          <h3 className="text-sm font-bold text-slate-800">Tidak Ada Sesi Latihan</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto leading-relaxed">
            Tidak ditemukan jadwal sesi absensi pada tanggal{" "}
            <span className="font-semibold text-slate-700">{todayFormatted}</span>. Silakan pilih tanggal lain di atas.
          </p>
        </div>
      ) : filteredStudents.length === 0 ? (
        <div className="py-12 text-center bg-white rounded-2xl border border-slate-200/60 p-6 shadow-sm">
          <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-700">
            {searchQuery ? "Pemain Tidak Ditemukan" : "Belum Ada Data Siswa"}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            {searchQuery
              ? `Tidak ada data pemain untuk kata kunci "${searchQuery}".`
              : "Belum ada siswa yang terdaftar pada sesi ini."}
          </p>
        </div>
      ) : (
        <>
          {sessionId && !isSessionClosed && !isCoachAttended && (
            <div
              role="button"
              tabIndex={0}
              onClick={onCheckInCoach}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onCheckInCoach();
                }
              }}
              className="bg-amber-50/95 border border-amber-200 text-amber-900 rounded-2xl p-3.5 mb-2 flex items-center space-x-2.5 shadow-xs cursor-pointer hover:bg-amber-100/70 active:scale-[0.99] transition-all"
            >
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <div className="text-xs min-w-0">
                <p className="font-bold text-amber-900 truncate">Wajib Absen Masuk</p>
                <p className="text-[11px] text-amber-700 leading-snug mt-0.5">
                  Silakan absen masuk sebelum menyimpan presensi siswa.
                </p>
              </div>
            </div>
          )}

          {sessionId && !isSessionClosed && isCoachAttended && !isSessionOpened && (
            <div className="bg-rose-50/95 border border-rose-200 text-rose-950 rounded-2xl p-3.5 mb-2 flex items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center space-x-2.5 min-w-0">
                <Clock className="w-5 h-5 text-[#C91D2E] shrink-0" />
                <div className="text-xs min-w-0">
                  <p className="font-bold text-rose-950 truncate">Sesi Belum Dibuka</p>
                  <p className="text-[11px] text-rose-800 leading-snug mt-0.5">
                    Buka sesi latihan terlebih dahulu untuk mengisi presensi manual siswa.
                  </p>
                </div>
              </div>
              {onOpenSession && (
                <button
                  type="button"
                  disabled={isOpeningSession}
                  onClick={onOpenSession}
                  className="px-3.5 py-1.5 bg-[#C91D2E] hover:bg-[#b01826] active:scale-95 text-white rounded-xl text-xs font-bold shrink-0 transition-all shadow-2xs cursor-pointer whitespace-nowrap flex items-center space-x-1.5 disabled:opacity-60"
                >
                  {isOpeningSession ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <PlayCircle className="w-3.5 h-3.5" />
                  )}
                  <span>Buka Sesi</span>
                </button>
              )}
            </div>
          )}

          {/* Section Header: Counter & Tombol Hadir Semua */}
          <div className="flex items-center justify-between pt-1 pb-1">
            <div className="flex items-center space-x-2">
              <span className="text-[13px] font-bold text-slate-800">Daftar Pemain</span>
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200/60">
                {filteredStudents.length} siswa
              </span>
            </div>

            {sessionId && !isSessionClosed && onMarkAllPresent && (
              <button
                type="button"
                disabled={isMarkingAll}
                onClick={() => {
                  if (!isCoachAttended) {
                    toast.warning("Wajib Absen Masuk", {
                      description: "Silakan absen masuk terlebih dahulu sebelum mengisi absensi siswa.",
                    });
                  } else if (!isSessionOpened) {
                    toast.warning("Sesi Belum Dibuka", {
                      description: "Buka sesi latihan terlebih dahulu.",
                    });
                  } else {
                    onMarkAllPresent();
                  }
                }}
                className={`text-xs font-bold px-3 py-1.5 rounded-xl transition-all flex items-center space-x-1.5 shadow-2xs active:scale-95 cursor-pointer ${
                  !isCoachAttended || !isSessionOpened
                    ? "bg-slate-100 text-slate-400 border border-slate-200 opacity-75"
                    : filteredStudents.length > 0 && filteredStudents.every((s) => currentAttendance[s.id] === "Hadir")
                    ? "bg-slate-100 hover:bg-slate-200/80 text-slate-700 border border-slate-200"
                    : "bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-emerald-600/20"
                }`}
              >
                {isMarkingAll ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : filteredStudents.length > 0 && filteredStudents.every((s) => currentAttendance[s.id] === "Hadir") ? (
                  <RotateCcw className="w-3.5 h-3.5" />
                ) : (
                  <CheckCheck className="w-3.5 h-3.5" />
                )}
                <span>
                  {filteredStudents.length > 0 && filteredStudents.every((s) => currentAttendance[s.id] === "Hadir")
                    ? "Kosongkan Semua"
                    : "Hadir Semua"}
                </span>
              </button>
            )}
          </div>

          {filteredStudents.map((std) => (
            <AttendanceStudentCard
              key={std.id}
              student={std}
              currentStatus={currentAttendance[std.id]}
              isSessionClosed={isSessionClosed}
              isSessionOpened={isSessionOpened}
              isCoachAttended={isCoachAttended}
              onSetStatus={onSetStatus}
            />
          ))}
        </>
      )}
    </div>
  );
}
