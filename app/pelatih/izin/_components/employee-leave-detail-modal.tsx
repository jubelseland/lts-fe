"use client";

import React, { useState, useMemo } from "react";
import {
  X,
  Briefcase,
  CalendarDays,
  Loader2,
  Trash2,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { useEmployeeLeaveDetail, useCancelEmployeeLeave } from "@/lib/api/employee/use-employee";
import { parseEmployeeLeaveItem } from "../_utils";
import type { IzinRequest } from "../_utils";
import { LeaveDocumentPreviewSection } from "./leave-document-preview";
import { calculateLeaveDuration } from "@/lib/utils/leave-calculator";
import { useModalScrollLock } from "@/lib/hooks/use-modal-scroll-lock";

interface EmployeeLeaveDetailModalProps {
  leaveId: string;
  initialData?: IzinRequest | null;
  onClose: () => void;
  onCanceled: () => void;
  isAdmin?: boolean;
  onApprove?: (id: string, name: string, notes?: string) => void;
  onReject?: (id: string, name: string, reason?: string) => void;
  isBusy?: boolean;
}

export function EmployeeLeaveDetailModal({
  leaveId,
  initialData,
  onClose,
  onCanceled,
  isAdmin = false,
  onApprove,
  onReject,
  isBusy = false,
}: EmployeeLeaveDetailModalProps) {
  useModalScrollLock(Boolean(leaveId));
  const { data: rawDetail, isLoading: isQueryLoading } = useEmployeeLeaveDetail(leaveId, {
    enabled: Boolean(leaveId),
  });
  const cancelMutation = useCancelEmployeeLeave();
  const [reviewNotes, setReviewNotes] = useState("");
  const [isCanceling, setIsCanceling] = useState(false);

  const detail: IzinRequest | null = useMemo(() => {
    if (initialData) return initialData;
    if (!rawDetail) return null;
    return parseEmployeeLeaveItem(rawDetail);
  }, [initialData, rawDetail]);

  const leaveCalc = useMemo(() => {
    if (!rawDetail?.start_date || !rawDetail?.end_date) return null;
    return calculateLeaveDuration(rawDetail.start_date, rawDetail.end_date);
  }, [rawDetail]);

  const isLoading = !initialData && isQueryLoading;

  const handleCancel = async () => {
    if (!confirm("Apakah Anda yakin ingin membatalkan permohonan cuti ini?")) return;
    setIsCanceling(true);
    const toastId = toast.loading("Membatalkan pengajuan cuti...");
    try {
      await cancelMutation.mutateAsync(leaveId);
      toast.success("Pengajuan cuti berhasil dibatalkan.", { id: toastId, duration: 3500 });
      onCanceled();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || "Gagal membatalkan pengajuan cuti.", { id: toastId, duration: 4000 });
    } finally {
      setIsCanceling(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="employee-leave-detail-title"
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
          <div className="px-5 pt-3.5 pb-3.5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0 shadow-xs">
                <Briefcase className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 id="employee-leave-detail-title" className="text-base font-extrabold text-slate-800 tracking-tight truncate">
                  Detail Pengajuan Cuti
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
                <span className="text-xs font-medium">Memuat detail cuti dari server...</span>
              </div>
            ) : detail ? (
              <>
                {/* STATUS & TIPE */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-800 bg-slate-100 px-3 py-1 rounded-xl border border-slate-200">
                      {detail.type}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 bg-slate-100/70 px-2.5 py-1 rounded-xl">
                      {detail.duration}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-xl border shadow-xs ${
                      detail.status === "pending"
                        ? "bg-amber-100 text-amber-800 border-amber-200"
                        : detail.status === "disetujui"
                        ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                        : "bg-rose-100 text-rose-800 border-rose-200"
                    }`}
                  >
                    {detail.status === "pending"
                      ? "Menunggu"
                      : detail.status === "disetujui"
                      ? "Disetujui"
                      : "Ditolak"}
                  </span>
                </div>

                {/* PEGAWAI / PEMOHON CARD */}
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 flex items-center space-x-3">
                  <div className="w-11 h-11 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-base border border-blue-200 shrink-0 shadow-2xs">
                    {detail.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-slate-800 truncate">{detail.name}</h4>
                    <div className="flex items-center space-x-2 text-[11px] text-slate-500 mt-0.5">
                      <span className="font-semibold text-blue-600">{detail.ku}</span>
                    </div>
                  </div>
                </div>

                {/* RENTANG WAKTU */}
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100 flex items-center space-x-3">
                  <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
                    <CalendarDays className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Periode Cuti / Izin
                    </span>
                    <span className="text-xs font-bold text-slate-800">{detail.date}</span>
                  </div>
                </div>

                {/* ALASAN / KETERANGAN */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Alasan / Keperluan
                  </span>
                  <p className="text-xs text-slate-700 leading-relaxed font-medium bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    &quot;{detail.reason}&quot;
                  </p>
                </div>

                {/* CATATAN PENINJAUAN (INPUT UNTUK ADMIN ATAU RIWAYAT) */}
                {isAdmin && detail.status === "pending" ? (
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
                      placeholder="Contoh: Mohon lengkapi lampiran izin..."
                      rows={2}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none"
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

                {/* LAMPIRAN BERKAS / SURAT */}
                <LeaveDocumentPreviewSection
                  documentUrl={detail.documentUrl}
                  title="Berkas Lampiran Cuti"
                  tone="blue"
                />
              </>
            ) : (
              <div className="py-8 text-center text-slate-400">
                <p className="text-xs">Data detail cuti tidak ditemukan.</p>
              </div>
            )}
          </div>

          {/* FOOTER ACTIONS */}
          <div className="p-4 sm:p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] border-t border-slate-100 bg-slate-50/80 flex flex-col sm:flex-row items-center gap-2.5 shrink-0">
            {isAdmin && detail?.status === "pending" && onApprove && onReject ? (
              <div className="flex items-center gap-2 w-full">
                <button
                  type="button"
                  disabled={isBusy || isCanceling}
                  onClick={() => {
                    onApprove(detail.id, detail.name, reviewNotes.trim() || undefined);
                    onClose();
                  }}
                  className="flex-1 py-2.5 bg-[#C91D2E] hover:bg-[#b01826] text-white rounded-xl text-xs font-bold transition-all shadow-sm shadow-[#C91D2E]/20 cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-1.5"
                >
                  {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>Setujui</span>
                </button>
                <button
                  type="button"
                  disabled={isBusy || isCanceling}
                  onClick={() => {
                    onReject(detail.id, detail.name, reviewNotes.trim() || "Mohon lengkapi lampiran izin.");
                    onClose();
                  }}
                  className="flex-1 py-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-1.5"
                >
                  <span>Tolak</span>
                </button>
              </div>
            ) : detail?.status === "pending" ? (
              <button
                type="button"
                disabled={isCanceling}
                onClick={handleCancel}
                className="w-full py-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center space-x-1"
              >
                {isCanceling ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                <span>Batalkan Pengajuan</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
