"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  BookOpen,
  CalendarClock,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  Lock,
  MapPin,
  PlayCircle,
  QrCode,
  User,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/store/i18n-store";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { getLocalizedText } from "@/lib/api/home/home.catalog";
import { sessionStatusLabel } from "../_utils";
import type { TrainingSession } from "../_utils/types";

interface CoachSessionCardProps {
  item: TrainingSession;
  isSelected: boolean;
  onOpenMateri: (item: TrainingSession) => void;
  onOpenSession?: (item: TrainingSession) => void;
  onCompleteSession?: (item: TrainingSession) => void;
  onViewAttendance?: (item: TrainingSession) => void;
  onShowQr?: (item: TrainingSession) => void;
  onOpenAbsensi?: (item: TrainingSession) => void;
  isAdmin?: boolean;
  onReschedule?: (item: TrainingSession) => void;
  onCancel?: (item: TrainingSession) => void;
}

export function CoachSessionCard({
  item,
  isSelected,
  onOpenMateri,
  onOpenSession,
  onCompleteSession,
  onViewAttendance,
  onShowQr,
  onOpenAbsensi,
  isAdmin: propIsAdmin,
  onReschedule,
  onCancel,
}: CoachSessionCardProps) {
  const router = useRouter();
  const { t } = useTranslation();
  const user = usePwaUserStore((state) => state.user);

  // Periksa apakah user memiliki hak akses Employee / Staff / Admin (bukan Coach)
  const roleStr = String(user?.role || "").toLowerCase();
  const rolesList = (user?.roles ?? []).map((r) => String(r).toLowerCase());
  const activeActor = String(user?.active_actor || "").toLowerCase();

  const isStaffUser =
    activeActor === "employee" ||
    activeActor === "admin" ||
    (activeActor !== "coach" && (
      roleStr === "employee" ||
      roleStr === "staff" ||
      roleStr === "pegawai" ||
      roleStr === "admin" ||
      roleStr === "superadmin" ||
      rolesList.some((r) => /employee|staff|pegawai|admin|superadmin/i.test(r))
    ));

  const isEmployeeRole = propIsAdmin !== undefined ? Boolean(propIsAdmin) : isStaffUser;
  const raw = item.rawSession || {};
  const ageClassName =
    getLocalizedText(raw.age_class?.name) ||
    getLocalizedText(raw.age_class?.title) ||
    getLocalizedText(raw.ageClass?.name) ||
    getLocalizedText(raw.ageClass?.title) ||
    getLocalizedText(raw.age_class_name) ||
    getLocalizedText(raw.ageClassName) ||
    getLocalizedText(raw.age_class) ||
    getLocalizedText(raw.squad?.age_class?.name) ||
    getLocalizedText(raw.squad?.age_class?.title) ||
    getLocalizedText(raw.squad?.ageClass?.name) ||
    getLocalizedText(raw.squad?.ageClass?.title) ||
    getLocalizedText(raw.squad?.age_class_name) ||
    getLocalizedText(raw.squad?.age_class) ||
    getLocalizedText(raw.batch?.age_class?.name) ||
    getLocalizedText(raw.batch?.age_class?.title) ||
    getLocalizedText(raw.batch?.ageClass?.name) ||
    getLocalizedText(item.ku) ||
    "Akademi";

  const displayDayName = getLocalizedText(item.dayName);
  const displayFullDate = getLocalizedText(item.fullDate);
  const displayTime = getLocalizedText(item.time);
  const displayLocation = getLocalizedText(item.location) || "Lapangan Akademi";
  const displayCoach = getLocalizedText(item.coach) || "Pelatih Akademi";
  const displayKu = getLocalizedText(item.ku) || ageClassName;
  const displayMateri = getLocalizedText(item.materi) || (displayKu ? `Materi Latihan ${displayKu}` : "Materi Latihan");
  const hasMateri = Boolean(displayMateri && displayMateri !== "-");
  const handleOpenSession = onOpenSession || onOpenAbsensi;

  // Tombol Reschedule & Batalkan Sesi HANYA tampil untuk role Employee / Admin (disembunyikan untuk akun coach)
  const canReschedule = isEmployeeRole && raw.can_reschedule !== false && item.status !== "completed" && item.status !== "cancelled";
  const canCancel = isEmployeeRole && raw.can_cancel !== false && item.status !== "completed" && item.status !== "cancelled";
  const canOpen = raw.can_open !== false && raw.can_start !== false && item.status === "scheduled" && !raw.attendance_opened_at;
  const canComplete = raw.can_complete !== false && (item.status === "opened" || Boolean(raw.attendance_opened_at && !raw.attendance_closed_at));
  const hasCoachAttended = Boolean(
    item.hasCoachAttended ||
    raw.coach_attendance ||
    raw.is_coach_attended ||
    raw.coach_checked_in ||
    raw.has_coach_attendance ||
    raw.employee_attendance ||
    raw.is_employee_attended ||
    raw.has_employee_attendance ||
    raw.employee_checked_in
  );

  return (
    <div
      className={`bg-white border p-5 rounded-3xl transition-all ${
        item.status === "cancelled"
          ? "border-rose-200 bg-gradient-to-br from-white via-white to-rose-50/25 shadow-xs"
          : isSelected || item.isToday
          ? "border-sky-500 shadow-sm bg-gradient-to-br from-white via-white to-sky-50/20"
          : "border-slate-100 hover:border-slate-200 shadow-[0_2px_12px_rgba(0,0,0,0.02)]"
      }`}
    >
      <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2.5">
        <div className="flex items-center space-x-2">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              item.status === "cancelled"
                ? "bg-rose-500 ring-2 ring-rose-200"
                : item.status === "opened"
                ? "bg-amber-500 ring-2 ring-amber-200 animate-pulse"
                : item.status === "completed"
                ? "bg-emerald-500 ring-2 ring-emerald-200"
                : "bg-sky-500 ring-2 ring-sky-200"
            }`}
          />
          <span className="text-sm font-semibold text-slate-800">
            {displayDayName}, {displayFullDate}
          </span>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap justify-end">
          <span
            className={`font-semibold text-[10px] px-2 py-0.5 rounded-full border ${
              item.status === "cancelled"
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : item.status === "opened"
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : item.status === "completed"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-sky-50 text-sky-700 border-sky-200"
            }`}
          >
            {sessionStatusLabel(item.status, t)}
          </span>
          {item.isToday && (
            <span className="bg-slate-100 text-slate-700 font-semibold text-[10px] px-2 py-0.5 rounded-full border border-slate-200">
              {t("student_schedule_today")}
            </span>
          )}
        </div>
      </div>

      <div className="space-y-2 text-xs text-slate-600 font-medium">
        <div className="flex items-center">
          <Clock className="w-4 h-4 text-sky-500 mr-2 flex-shrink-0" />
          <span>{displayTime}</span>
        </div>

        <div className="flex items-center">
          <MapPin className="w-4 h-4 text-rose-500 mr-2 flex-shrink-0" />
          <span>{displayLocation}</span>
        </div>

        <div className="flex items-center text-slate-700 font-semibold pt-1">
          <User className="w-4 h-4 text-amber-500 mr-2 flex-shrink-0" />
          <span>
            {t("student_schedule_coach_label")}:{" "}
            <strong className="text-slate-900">{displayCoach}</strong>
          </span>
        </div>

        {hasMateri ? (
          <button
            type="button"
            onClick={() => onOpenMateri(item)}
            className="flex items-center w-full text-left text-slate-700 font-semibold pt-1 rounded-xl hover:bg-sky-50/80 active:scale-[0.99] transition-all cursor-pointer -mx-1 px-1 py-1 group"
            aria-label={t("student_schedule_materi_open")}
          >
            <BookOpen className="w-4 h-4 text-sky-500 mr-2 flex-shrink-0" />
            <span className="flex-1 min-w-0">
              {t("student_schedule_materi_label")}:{" "}
              <strong className="text-sky-700 underline decoration-sky-300 underline-offset-2">
                {displayMateri}
              </strong>
            </span>
            <ChevronRight className="w-4 h-4 text-sky-500 flex-shrink-0 ml-1 group-hover:translate-x-0.5 transition-transform" />
          </button>
        ) : (
          <div className="flex items-center text-slate-700 font-semibold pt-1">
            <BookOpen className="w-4 h-4 text-sky-500 mr-2 flex-shrink-0" />
            <span>
              {t("student_schedule_materi_label")}: <strong className="text-slate-900">{displayMateri}</strong>
            </span>
          </div>
        )}
      </div>

      {/* Bottom Skuad Tag */}
      <div className="pt-3 mt-3 border-t border-slate-50 flex items-center">
        <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-1 rounded-xl">
          <Users className="w-3.5 h-3.5 text-slate-500" />
          {displayKu}
        </span>
      </div>

      <div className="pt-3 mt-3 border-t border-slate-100 space-y-2.5">
        {item.status === "cancelled" && (
          <div className="flex items-center justify-center">
            <span className="inline-flex items-center space-x-1.5 text-xs font-semibold text-rose-600 bg-rose-50/80 px-3 py-2 rounded-xl border border-rose-200/70 select-none w-full justify-center">
              <XCircle className="w-4 h-4 text-rose-500" />
              <span>Sesi Dibatalkan</span>
            </span>
          </div>
        )}

        {/* Action Buttons Grid (Ukuran Tombol Seragam) */}
        {item.status === "completed" ? (
          <div className="pt-0.5">
            <button
              type="button"
              onClick={() => {
                if (onViewAttendance) {
                  onViewAttendance(item);
                } else if (handleOpenSession) {
                  handleOpenSession(item);
                }
              }}
              className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 py-2.5 px-4 rounded-xl border border-emerald-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Lihat Presensi Siswa</span>
            </button>
          </div>
        ) : item.status === "opened" ? (
          <div className="space-y-2 pt-0.5">
            {/* Baris 1: Aksi Utama Sesi Berjalan */}
            <div className="grid grid-cols-2 gap-2">
              {onShowQr && (
                <button
                  type="button"
                  onClick={() => onShowQr(item)}
                  className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100 py-2.5 px-3 rounded-xl border border-sky-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                  title="Buka QR Presensi Siswa"
                >
                  <QrCode className="w-4 h-4 text-sky-600" />
                  <span>QR Code</span>
                </button>
              )}
              {canComplete && (
                <button
                  type="button"
                  onClick={() => {
                    if (onCompleteSession) {
                      onCompleteSession(item);
                    } else if (handleOpenSession) {
                      handleOpenSession(item);
                    }
                  }}
                  className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 py-2.5 px-3 rounded-xl border border-emerald-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                  title="Selesaikan dan Tutup Sesi Latihan"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Selesaikan Sesi</span>
                </button>
              )}
            </div>

            {/* Baris 2: Manajemen Jadwal Sesi (Ukuran Seragam) */}
            {(canReschedule || canCancel) && (
              <div className="grid grid-cols-2 gap-2">
                {onReschedule && canReschedule && (
                  <button
                    type="button"
                    onClick={() => onReschedule(item)}
                    className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 py-2.5 px-3 rounded-xl border border-amber-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                    title="Reschedule Sesi Latihan"
                  >
                    <CalendarClock className="w-4 h-4 text-amber-600" />
                    <span>Reschedule</span>
                  </button>
                )}
                {onCancel && canCancel && (
                  <button
                    type="button"
                    onClick={() => onCancel(item)}
                    className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 py-2.5 px-3 rounded-xl border border-rose-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                    title="Batalkan Sesi Latihan"
                  >
                    <XCircle className="w-4 h-4 text-rose-500" />
                    <span>Batalkan Sesi</span>
                  </button>
                )}
              </div>
            )}
          </div>
        ) : item.status === "scheduled" ? (
          <div className="space-y-2 pt-0.5">
            {/* Baris 1: Aksi Utama Sesi Terjadwal */}
            <div className="grid grid-cols-2 gap-2">
              {hasCoachAttended ? (
                <span
                  className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 py-2.5 px-3 rounded-xl border border-emerald-200 shadow-2xs select-none"
                  title="Pelatih sudah melakukan absensi masuk"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Sudah Absen</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => router.push(`/pelatih/absen-masuk?sessionId=${item.id}`)}
                  className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-sky-700 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 py-2.5 px-3 rounded-xl border border-sky-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                  title="Absensi Selfie Pelatih"
                >
                  <Camera className="w-4 h-4 text-sky-600" />
                  <span>Absen Masuk</span>
                </button>
              )}

              {canOpen && handleOpenSession ? (
                hasCoachAttended ? (
                  <button
                    type="button"
                    onClick={() => handleOpenSession(item)}
                    className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 py-2.5 px-3 rounded-xl border border-emerald-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                    title="Buka Absensi Sesi Latihan"
                  >
                    <PlayCircle className="w-4 h-4 text-emerald-600" />
                    <span>Buka Absensi</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      toast.warning("Wajib Absen Masuk", {
                        description: "Silakan absen masuk terlebih dahulu.",
                        duration: 3500,
                      });
                    }}
                    className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-slate-400 bg-slate-100 hover:bg-slate-200/70 py-2.5 px-3 rounded-xl border border-slate-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                    title="Terkunci: Wajib Absen Masuk terlebih dahulu"
                  >
                    <Lock className="w-4 h-4 text-slate-400" />
                    <span>Buka Absensi</span>
                  </button>
                )
              ) : (
                <div />
              )}
            </div>

            {/* Baris 2: Manajemen Jadwal Sesi (Ukuran Seragam) */}
            {(canReschedule || canCancel) && (
              <div className="grid grid-cols-2 gap-2">
                {onReschedule && canReschedule && (
                  <button
                    type="button"
                    onClick={() => onReschedule(item)}
                    className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 py-2.5 px-3 rounded-xl border border-amber-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                    title="Reschedule Sesi Latihan"
                  >
                    <CalendarClock className="w-4 h-4 text-amber-600" />
                    <span>Reschedule</span>
                  </button>
                )}
                {onCancel && canCancel && (
                  <button
                    type="button"
                    onClick={() => onCancel(item)}
                    className="w-full inline-flex items-center justify-center space-x-1.5 text-xs font-bold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 py-2.5 px-3 rounded-xl border border-rose-200 transition-colors cursor-pointer active:scale-95 shadow-2xs"
                    title="Batalkan Sesi Latihan"
                  >
                    <XCircle className="w-4 h-4 text-rose-500" />
                    <span>Batalkan Sesi</span>
                  </button>
                )}
              </div>
            )}

            {/* Peringatan visual jika belum absen masuk (Diletakkan di paling bawah setelah seluruh tombol) */}
            {!hasCoachAttended && (
              <div className="flex items-center space-x-1.5 px-2.5 py-1.5 bg-amber-50/90 rounded-xl border border-amber-200/70 text-[11px] text-amber-800 font-medium">
                <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>
                  Sesi terkunci. Silakan lakukan <strong>Absen Masuk</strong> sebelum membuka presensi sesi.
                </span>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
