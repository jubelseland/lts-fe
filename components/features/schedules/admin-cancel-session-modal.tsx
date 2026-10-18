"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { X, AlertTriangle, XCircle } from "lucide-react";
import { employeeService } from "@/lib/api/employee/employee.service";
import { getLocalizedText } from "@/lib/api/home/home.catalog";
import type { TrainingSession } from "@/app/pelatih/jadwal/_utils";
import { useModalScrollLock } from "@/lib/hooks/use-modal-scroll-lock";

interface AdminCancelSessionModalProps {
  session: TrainingSession | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (cancelledSessionId: string) => void;
}

export function AdminCancelSessionModal({
  session,
  isOpen,
  onClose,
  onSuccess,
}: AdminCancelSessionModalProps) {
  useModalScrollLock(isOpen);
  const [reason, setReason] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen || !session) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      toast.error("Alasan pembatalan wajib diisi");
      return;
    }

    setIsLoading(true);
    try {
      await employeeService.cancelSession(session.id, reason.trim());
      toast.success("Sesi latihan berhasil dibatalkan!");
      onSuccess(session.id);
      onClose();
    } catch (err: any) {
      toast.error("Gagal membatalkan sesi", {
        description: err?.message || "Terjadi kesalahan saat membatalkan sesi",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-cancel-session-title"
      data-no-pull-refresh="true"
      className="fixed inset-0 z-[80] flex justify-center pointer-events-auto select-none overflow-x-hidden touch-none"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200 touch-none overscroll-none"
        onClick={onClose}
        onTouchMove={(e) => e.preventDefault()}
      />

      {/* PWA Shell Container: bottom sheet drawer */}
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
              <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center shrink-0 shadow-xs">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 id="admin-cancel-session-title" className="text-base font-extrabold text-slate-800 tracking-tight truncate">
                  Batalkan Sesi Latihan
                </h2>
                <p className="text-xs text-slate-400 font-medium truncate">
                  Pembatalan sesi latihan terjadwal
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-2"
              aria-label="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Session Summary Card */}
          <div className="px-5 pt-3 shrink-0">
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3 text-xs space-y-1">
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span className="text-slate-900 font-extrabold">{getLocalizedText(session.ku)}</span>
                <span className="text-slate-600 font-semibold">{session.time}</span>
              </div>
              <div className="text-[11px] text-slate-500">
                {session.dayName}, {session.fullDate} &bull; {getLocalizedText(session.location)}
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden w-full max-w-full min-w-0">
            <div className="overflow-y-auto overflow-x-hidden px-5 py-3.5 space-y-3.5 flex-1 text-xs w-full max-w-full touch-pan-y overscroll-contain min-w-0">
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-2xl flex items-start space-x-2 text-rose-800">
                <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  Status sesi ini akan ditandai sebagai <strong>Dibatalkan</strong> dan akan tertera pada jadwal siswa.
                </p>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Alasan Pembatalan</label>
                <textarea
                  rows={3}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Hujan badai petir / Lapangan sedang tidak dapat digunakan..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:bg-white focus:ring-2 focus:ring-rose-500 resize-none"
                />
              </div>
            </div>

            {/* Actions Footer */}
            <div className="p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] border-t border-slate-100 bg-white flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-all cursor-pointer text-xs"
              >
                Kembali
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl transition-all shadow-md cursor-pointer disabled:opacity-60 text-xs inline-flex items-center justify-center space-x-1.5"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>{isLoading ? "Membatalkan..." : "Ya, Batalkan"}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
