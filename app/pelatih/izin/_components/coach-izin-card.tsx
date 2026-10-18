"use client";

import React from "react";
import {
  Briefcase,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Eye,
  ExternalLink,
  FileText,
  Loader2,
  Paperclip,
  XCircle,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { getInlinePreviewUrl } from "../_utils";
import type { IzinRequest, ViewScope } from "../_utils";

interface CoachIzinCardProps {
  req: IzinRequest;
  viewScope: ViewScope;
  isBusy: boolean;
  isAdmin?: boolean;
  isCoach?: boolean;
  isEmployee?: boolean;
  onSelect: () => void;
  onApprove: (id: string, name: string) => void;
  onReject: (id: string, name: string) => void;
}

export function CoachIzinCard({
  req,
  viewScope,
  isBusy,
  isAdmin = false,
  isCoach = false,
  isEmployee = false,
  onSelect,
  onApprove,
  onReject,
}: CoachIzinCardProps) {
  const { t } = useTranslation();
  const isPending = req.status === "pending";
  const isApproved = req.status === "disetujui";

  // Untuk cuti pegawai: HANYA yang memiliki hak akses Admin yang berwenang menyetujui.
  // Untuk izin siswa: Pelatih (coach), admin, dan employee berwenang menyetujui.
  const canApprove =
    isPending &&
    (viewScope === "siswa" ? Boolean(isCoach || isAdmin || isEmployee) : Boolean(isAdmin));

  const isSick =
    req.type?.toLowerCase().includes("sakit") ||
    req.ku?.toLowerCase().includes("sakit");

  return (
    <div
      onClick={onSelect}
      className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs hover:shadow-md hover:border-slate-300/90 transition-all duration-200 relative overflow-hidden cursor-pointer group flex flex-col gap-3"
    >
      {/* 1. Header: Avatar/Icon + Nama & Kategori + Status Badge */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {viewScope === "siswa" ? (
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br from-sky-50 to-sky-100/70 text-sky-700 border border-sky-200/60 flex items-center justify-center font-extrabold text-sm shrink-0 shadow-2xs">
              {req.name ? req.name.charAt(0).toUpperCase() : "S"}
            </div>
          ) : (
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br from-rose-50 to-rose-100/70 text-[#C91D2E] border border-rose-100 flex items-center justify-center shrink-0 shadow-2xs">
              <Briefcase className="w-5 h-5" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h3 className="text-sm sm:text-[15px] font-extrabold text-slate-800 leading-tight truncate">
              {req.name}
            </h3>
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              {viewScope === "siswa" && req.ku && (
                <span className="text-[10px] font-bold text-sky-700 bg-sky-50 border border-sky-100/80 px-2 py-0.5 rounded-md">
                  {req.ku}
                </span>
              )}
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                  isSick
                    ? "bg-rose-50 text-rose-700 border-rose-200/70"
                    : "bg-amber-50 text-amber-700 border-amber-200/70"
                }`}
              >
                {viewScope === "pegawai"
                  ? req.ku || req.type || "Cuti Pegawai"
                  : req.type || "Izin"}
              </span>
            </div>
          </div>
        </div>

        {/* Status Badge (Top Right) */}
        <div className="shrink-0">
          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border shadow-2xs ${
              isPending
                ? "bg-amber-50 text-amber-700 border-amber-200/80"
                : isApproved
                ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                : "bg-rose-50 text-rose-700 border-rose-200/80"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full mr-1.5 shrink-0 ${
                isPending
                  ? "bg-amber-500 animate-pulse"
                  : isApproved
                  ? "bg-emerald-500"
                  : "bg-rose-500"
              }`}
            />
            {t(
              `leave_status_${
                req.status === "disetujui"
                  ? "approved"
                  : req.status === "ditolak"
                  ? "rejected"
                  : "pending"
              }`
            )}
          </span>
        </div>
      </div>

      {/* 2. Full-width Rentang Tanggal & Durasi (Tidak tertekan, tidak ada kata terpotong) */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100">
        <div className="flex items-center gap-2 min-w-0">
          <CalendarDays className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-700 truncate">
            {req.date}
          </span>
        </div>
        <span className="shrink-0 text-[10px] sm:text-[11px] font-black text-slate-700 bg-white border border-slate-200/80 px-2 py-0.5 rounded-lg shadow-2xs whitespace-nowrap">
          {req.duration}
        </span>
      </div>

      {/* 3. Keterangan & Dokumen (Bersih & Rapi tanpa nested box berlebih) */}
      <div className="rounded-xl bg-slate-50/70 border border-slate-100/90 p-3 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <FileText className="w-3 h-3 text-slate-400" />
            Keterangan
          </span>
          {req.documentUrl && (
            <a
              href={getInlinePreviewUrl(req.documentUrl)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-600 hover:text-sky-700 bg-white hover:bg-sky-50 border border-sky-100 px-2.5 py-0.5 rounded-lg transition-colors shadow-2xs cursor-pointer active:scale-95"
            >
              <Paperclip className="w-3 h-3 text-sky-500" />
              <span>Dokumen</span>
              <ExternalLink className="w-2.5 h-2.5 text-sky-400" />
            </a>
          )}
        </div>
        <p className="text-xs text-slate-700 font-medium leading-relaxed line-clamp-2">
          {req.reason || "Tidak ada keterangan tertulis."}
        </p>
      </div>

      {/* 4. Footer Actions */}
      {canApprove ? (
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className="flex-1 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs active:scale-[0.98]"
          >
            <Eye className="w-4 h-4 text-slate-400" />
            <span>Detail</span>
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={(e) => {
              e.stopPropagation();
              onApprove(req.id, req.name);
            }}
            className="flex-1 bg-[#C91D2E] hover:bg-[#b01826] text-white text-xs font-bold py-2.5 rounded-xl transition-all shadow-sm shadow-[#C91D2E]/20 cursor-pointer active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            {isBusy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>{t("coach_leave_approve") || "Setujui"}</span>
              </>
            )}
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={(e) => {
              e.stopPropagation();
              onReject(req.id, req.name);
            }}
            className="w-10 h-10 bg-rose-50 hover:bg-rose-100 border border-rose-200/70 rounded-xl flex items-center justify-center text-rose-600 transition-all shrink-0 cursor-pointer active:scale-[0.98] disabled:opacity-50"
            title={t("coach_leave_reject") || "Tolak Permohonan"}
          >
            <XCircle className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="text-[11px] font-medium text-slate-400">
            {req.timestamp
              ? new Date(req.timestamp).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : viewScope === "siswa"
              ? "Permohonan Izin Siswa"
              : "Permohonan Cuti Pegawai"}
          </span>
          <span className="font-bold text-sky-600 group-hover:text-sky-700 flex items-center gap-1">
            <span>Lihat Detail</span>
            <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      )}
    </div>
  );
}
