"use client";

import React, { useState, useMemo } from "react";
import {
  X,
  FileText,
  CalendarDays,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";
import { useCoachStudentLeaveDetail } from "@/lib/api/coach/use-coach";
import { parseLeaveItem } from "../_utils";
import type { IzinRequest } from "../_utils";
import { LeaveDocumentPreviewSection } from "./leave-document-preview";
import { useModalScrollLock } from "@/lib/hooks/use-modal-scroll-lock";

interface StudentLeaveDetailModalProps {
  leaveId: string;
  onClose: () => void;
  onApprove: (id: string, name: string, notes?: string) => Promise<void>;
  onReject: (id: string, name: string, reason?: string) => Promise<void>;
  isBusy: boolean;
  canApprove?: boolean;
}

export function StudentLeaveDetailModal({
  leaveId,
  onClose,
  onApprove,
  onReject,
  isBusy,
  canApprove = false,
}: StudentLeaveDetailModalProps) {
  useModalScrollLock(Boolean(leaveId));
  const { data: rawDetail, isLoading } = useCoachStudentLeaveDetail(leaveId);
  const [reviewNotes, setReviewNotes] = useState("");

  const detail: IzinRequest | null = useMemo(() => {
    if (!rawDetail) return null;
    return parseLeaveItem(rawDetail);
  }, [rawDetail]);

  const rawItem = rawDetail as any;
  const student = rawItem?.student || rawItem?.user || {};
  const nisn = student?.nisn || rawItem?.nisn || null;
  const parentContact = student?.emergency_contact || student?.parent_phone || student?.phone || null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-leave-detail-title"
      data-no-pull-refresh="true"
      className="fixed inset-0 z-[80] flex justify-center pointer-events-auto overflow-x-hidden touch-none"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200 touch-none overscroll-none"
        onClick={onClose}
        onTouchMove={(e) => e.preventDefault()}
      />

      {/* PWA Shell Container: aligns perfectly with max-w-md bottom sheet drawer */}
      <div className="relative w-full max-w-md h-full flex flex-col justify-end pointer-events-none z-10 overflow-x-hidden">
        <div
          className="bg-white w-full max-w-full rounded-t-[32px] overflow-hidden shadow-[0_-8px_32px_rgba(0,0,0,0.2)] border-t border-slate-100 max-h-[90dvh] flex flex-col pointer-events-auto animate-in slide-in-from-bottom duration-250 text-slate-800"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Drag Handle Bar */}
          <div className="w-12 h-1.5 bg-slate-200 hover:bg-slate-300 rounded-full mx-auto mt-3 shrink-0" />

          {/* Header */}
          <div className="px-5 pt-3.5 pb-3.5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white min-w-0">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0 shadow-xs">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 id="student-leave-detail-title" className="text-base font-extrabold text-slate-800 tracking-tight truncate">
                  Detail Pengajuan Izin Siswa
                </h2>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-2"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* CONTENT */}
          <div className="p-5 overflow-y-auto overflow-x-hidden flex-1 space-y-4 text-slate-700 w-full max-w-full touch-pan-y overscroll-contain min-w-0">
            {isLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-slate-400 space-y-2">
                <Loader2 className="w-8 h-8 animate-spin text-sky-600" />
                <span className="text-xs font-medium">Memuat detail izin dari server...</span>
              </div>
            ) : detail ? (
              <>
                {/* STATUS & TIPE */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-xl text-xs font-bold border ${
                        detail.type === "Sakit"
                          ? "bg-orange-50 text-orange-600 border-orange-200"
                          : "bg-sky-50 text-sky-600 border-sky-200"
                      }`}
                    >
                      {detail.type}
                    </span>
                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-xl border border-slate-200">
                      {detail.duration}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg border shadow-xs ${
                      detail.status === "pending"
                        ? "bg-amber-100 text-amber-700 border-amber-200"
                        : detail.status === "disetujui"
                        ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                        : "bg-rose-100 text-rose-700 border-rose-200"
                    }`}
                  >
                    {detail.status === "disetujui" ? "Disetujui" : detail.status === "ditolak" ? "Ditolak" : "Menunggu"}
                  </span>
                </div>

                {/* SISWA CARD */}
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 flex items-center space-x-3">
                  <div className="w-11 h-11 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-base border border-sky-200 shrink-0">
                    {detail.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-slate-800 truncate">{detail.name}</h4>
                    <div className="flex items-center space-x-2 text-[11px] text-slate-500 mt-0.5">
                      <span className="font-semibold text-sky-600">{detail.ku}</span>
                      {nisn && (
                        <>
                          <span>•</span>
                          <span>NISN: {nisn}</span>
                        </>
                      )}
                    </div>
                    {parentContact && (
                      <p className="text-[10px] text-slate-400 mt-0.5">Kontak: {parentContact}</p>
                    )}
                  </div>
                </div>

                {/* TANGGAL */}
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Periode Izin</span>
                  <p className="text-xs font-bold text-slate-800 flex items-center">
                    <CalendarDays className="w-3.5 h-3.5 mr-1.5 text-sky-600" />
                    {detail.date}
                  </p>
                </div>

                {/* ALASAN */}
                <div className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Keterangan / Alasan</span>
                  <p className="text-xs text-slate-700 leading-relaxed font-medium bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    &quot;{detail.reason}&quot;
                  </p>
                </div>

                {/* CATATAN PENINJAUAN (INPUT ATAU RIWAYAT) */}
                {detail.status === "pending" ? (
                  <div className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Catatan Peninjauan
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">Opsional</span>
                    </div>
                    <textarea
                      value={reviewNotes}
                      onChange={(e) => setReviewNotes(e.target.value)}
                      placeholder="Tambahkan catatan persetujuan atau alasan penolakan izin..."
                      rows={2}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500 transition-all resize-none"
                    />
                  </div>
                ) : detail.reviewNotes ? (
                  <div className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Catatan Peninjauan
                    </span>
                    <p className="text-xs text-slate-700 font-medium leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      &quot;{detail.reviewNotes}&quot;
                    </p>
                  </div>
                ) : null}

                {/* LAMPIRAN BERKAS / DOKUMEN */}
                <LeaveDocumentPreviewSection
                  documentUrl={detail.documentUrl}
                  title="Berkas Lampiran Izin"
                  tone="sky"
                />
              </>
            ) : (
              <div className="py-8 text-center text-slate-400">
                <p className="text-xs">Data detail izin tidak ditemukan.</p>
              </div>
            )}
          </div>

          {/* FOOTER ACTIONS */}
          <div className="p-4 sm:p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] border-t border-slate-100 bg-slate-50/80 flex items-center space-x-3 shrink-0">
            {detail?.status === "pending" && canApprove ? (
              <>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={async () => {
                    await onReject(detail.id, detail.name, reviewNotes.trim() || undefined);
                    onClose();
                  }}
                  className="flex-1 py-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-1"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Tolak</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={async () => {
                    await onApprove(detail.id, detail.name, reviewNotes.trim() || undefined);
                    onClose();
                  }}
                  className="flex-2 py-2.5 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-1.5"
                >
                  {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  <span>Setujui Izin</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                Tutup
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
