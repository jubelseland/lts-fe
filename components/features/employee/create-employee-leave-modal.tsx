"use client";

import React, { useState, useMemo } from "react";
import { toast } from "sonner";
import {
  X,
  FileText,
  UploadCloud,
  Loader2,
  Briefcase,
  Paperclip,
  HeartPulse,
  Building2,
  Check,
  Calendar,
  CalendarDays,
  Sparkles,
  Info,
} from "lucide-react";
import { useCreateEmployeeLeave, useEmployeeLeaveTypes } from "@/lib/api/employee/use-employee";
import { calculateLeaveDuration } from "@/lib/utils/leave-calculator";
import { useModalScrollLock } from "@/lib/hooks/use-modal-scroll-lock";

function formatDateDisplay(dateStr: string) {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }
  return dateStr;
}

interface CreateEmployeeLeaveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type LeaveType = string;

interface LeaveTypeOption {
  value: LeaveType;
  label: string;
  desc: string;
  icon: typeof Briefcase;
  accentBg: string;
  accentText: string;
  accentBorder: string;
}

const DEFAULT_LEAVE_TYPES: LeaveTypeOption[] = [
  {
    value: "annual_leave",
    label: "Cuti Kerja",
    desc: "Cuti tahunan",
    icon: Briefcase,
    accentBg: "bg-sky-50",
    accentText: "text-sky-600",
    accentBorder: "border-sky-500 ring-2 ring-sky-500/20",
  },
  {
    value: "permission",
    label: "Izin Kerja",
    desc: "Keperluan izin",
    icon: FileText,
    accentBg: "bg-amber-50",
    accentText: "text-amber-600",
    accentBorder: "border-amber-500 ring-2 ring-amber-500/20",
  },
  {
    value: "sick",
    label: "Sakit",
    desc: "Istirahat medis",
    icon: HeartPulse,
    accentBg: "bg-rose-50",
    accentText: "text-rose-600",
    accentBorder: "border-rose-500 ring-2 ring-rose-500/20",
  },
];

export function CreateEmployeeLeaveModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateEmployeeLeaveModalProps) {
  useModalScrollLock(isOpen);
  const { data: apiLeaveTypes } = useEmployeeLeaveTypes({ enabled: isOpen });

  const resolvedOptions: LeaveTypeOption[] = useMemo(() => {
    if (!apiLeaveTypes || !Array.isArray(apiLeaveTypes) || apiLeaveTypes.length === 0) {
      return DEFAULT_LEAVE_TYPES;
    }

    return apiLeaveTypes.map((item: any) => {
      const val =
        typeof item === "string"
          ? item
          : String(item.value || item.id || item.code || item.slug || item.key || "annual_leave");
      const name =
        typeof item === "string"
          ? item
          : String(item.name || item.label || item.title || val);
      const desc =
        typeof item === "object" ? String(item.description || item.desc || "") : "";

      const lowerVal = val.toLowerCase();
      let icon = Briefcase;
      let accentBg = "bg-sky-50";
      let accentText = "text-sky-600";
      let accentBorder = "border-sky-500 ring-2 ring-sky-500/20";
      let fallbackDesc = "Cuti kerja";

      if (lowerVal.includes("sick") || lowerVal.includes("sakit")) {
        icon = HeartPulse;
        accentBg = "bg-rose-50";
        accentText = "text-rose-600";
        accentBorder = "border-rose-500 ring-2 ring-rose-500/20";
        fallbackDesc = "Istirahat medis";
      } else if (
        lowerVal.includes("permit") ||
        lowerVal.includes("permission") ||
        lowerVal.includes("izin")
      ) {
        icon = FileText;
        accentBg = "bg-amber-50";
        accentText = "text-amber-600";
        accentBorder = "border-amber-500 ring-2 ring-amber-500/20";
        fallbackDesc = "Keperluan izin";
      } else if (lowerVal.includes("dinas") || lowerVal.includes("tugas")) {
        icon = Building2;
        accentBg = "bg-indigo-50";
        accentText = "text-indigo-600";
        accentBorder = "border-indigo-500 ring-2 ring-indigo-500/20";
        fallbackDesc = "Kegiatan luar";
      }

      return {
        value: val,
        label: name || val,
        desc: desc || fallbackDesc,
        icon,
        accentBg,
        accentText,
        accentBorder,
      };
    });
  }, [apiLeaveTypes]);

  const [leaveType, setLeaveType] = useState<LeaveType>("annual_leave");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);

  const createLeaveMutation = useCreateEmployeeLeave();

  // Hitung durasi hari secara dinamis (Hari Minggu & Hari Libur Nasional tidak dihitung)
  const leaveCalculation = useMemo(() => {
    return calculateLeaveDuration(startDate, endDate);
  }, [startDate, endDate]);

  const durationDays = leaveCalculation?.totalDays ?? null;

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      if (selected.size > 5 * 1024 * 1024) {
        toast.error("Ukuran file maksimal 5 MB");
        return;
      }
      setFile(selected);
      if (selected.type.startsWith("image/")) {
        setFilePreview(URL.createObjectURL(selected));
      } else {
        setFilePreview(null);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!startDate || !endDate) {
      toast.error("Pilih tanggal mulai dan selesai");
      return;
    }

    if (new Date(startDate) > new Date(endDate)) {
      toast.error("Tanggal mulai tidak boleh melebihi tanggal selesai");
      return;
    }

    if (leaveCalculation && leaveCalculation.totalDays <= 0) {
      toast.error("Tanggal yang dipilih merupakan hari libur.");
      return;
    }

    if (!reason.trim()) {
      toast.error("Tuliskan alasan permohonan");
      return;
    }

    const toastId = toast.loading("Mengirim pengajuan...");

    try {
      // Body payload lengkap: leave_type, start_date, end_date, reason, attachment, duration
      const formData = new FormData();
      formData.append("leave_type", leaveType);
      formData.append("type", leaveType);
      formData.append("category", leaveType);
      formData.append("start_date", startDate);
      formData.append("end_date", endDate);
      formData.append("reason", reason.trim());
      if (durationDays !== null) {
        formData.append("duration", String(durationDays));
        formData.append("total_days", String(durationDays));
        formData.append("days", String(durationDays));
      }
      if (file) {
        formData.append("attachment", file);
      }

      await createLeaveMutation.mutateAsync(formData);

      toast.success("Pengajuan Berhasil Dikirim", {
        id: toastId,
        description: "Permohonan Anda akan segera ditinjau.",
        duration: 3000,
      });

      // Reset form
      setLeaveType("annual_leave");
      setStartDate("");
      setEndDate("");
      setReason("");
      setFile(null);
      setFilePreview(null);

      onSuccess?.();
      onClose();
    } catch (err: any) {
      const errorCode = typeof err?.data?.error_code === "string" ? err.data.error_code : "";
      const apiMessage = typeof err?.data?.message === "string" ? err.data.message : "";
      let title = "Gagal Mengirim Pengajuan";
      let msg = err?.message || "Gagal mengirim pengajuan cuti. Silakan coba lagi.";
      if (errorCode === "LEAVE_DAILY_LIMIT") {
        // Batas 1 pengajuan per hari kalender (bukan bentrok tanggal cuti):
        // tampilkan pesan backend yang menyebut kapan bisa mengajukan lagi.
        title = "Batas Pengajuan Harian";
        msg = apiMessage || "Anda sudah mengajukan izin hari ini. Silakan ajukan lagi besok.";
      } else if (msg.includes("employee.")) {
        msg = "Gagal mengirim pengajuan cuti. Silakan coba lagi.";
      }
      toast.error(title, {
        id: toastId,
        description: msg,
        duration: 5000,
      });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-employee-leave-title"
      data-no-pull-refresh="true"
      className="fixed inset-0 z-[80] flex justify-center pointer-events-auto overflow-x-hidden touch-none"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200 touch-none overscroll-none"
        onClick={onClose}
        onTouchMove={(e) => e.preventDefault()}
      />

      {/* PWA Shell Container */}
      <div className="relative w-full max-w-md h-full flex flex-col justify-end pointer-events-none z-10 overflow-x-hidden">
        <div
          className="bg-white w-full max-w-full rounded-t-[32px] overflow-hidden shadow-[0_-8px_32px_rgba(0,0,0,0.2)] border-t border-slate-100 max-h-[92dvh] flex flex-col pointer-events-auto animate-in slide-in-from-bottom duration-250 text-slate-800"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Drag Handle Bar */}
          <div className="w-12 h-1.5 bg-slate-200 hover:bg-slate-300 rounded-full mx-auto mt-3 shrink-0" />

          {/* Header */}
          <div className="px-5 pt-3 pb-3 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0 shadow-xs">
                <Briefcase className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 id="create-employee-leave-title" className="text-base font-extrabold text-slate-800 tracking-tight truncate">
                  Ajukan Izin & Cuti
                </h2>
                <p className="text-xs text-slate-400 font-medium truncate">
                  Formulir permohonan izin & cuti kerja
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

          {/* Form Content */}
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden w-full max-w-full min-w-0">
            <div className="overflow-y-auto overflow-x-hidden px-4 sm:px-5 py-4 space-y-4 flex-1 w-full max-w-full touch-pan-y overscroll-contain min-w-0">
              {/* 1. Jenis Pengajuan */}
              <div className="w-full min-w-0">
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700">
                    <Sparkles className="w-3.5 h-3.5 text-sky-500" />
                    <span>Jenis Pengajuan</span>
                    <span className="text-red-500">*</span>
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-2 w-full min-w-0">
                  {resolvedOptions.map((opt) => {
                    const isSelected = leaveType === opt.value;
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setLeaveType(opt.value)}
                        className={`relative p-2.5 sm:p-3 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between min-h-[72px] min-w-0 overflow-hidden ${
                          isSelected
                            ? `${opt.accentBg} ${opt.accentBorder} shadow-xs`
                            : "border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <div
                            className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                              isSelected ? `${opt.accentText} bg-white shadow-2xs` : "text-slate-400 bg-white/80"
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                          </div>
                          {isSelected && (
                            <div className="w-4 h-4 rounded-full bg-sky-500 text-white flex items-center justify-center shadow-2xs shrink-0">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </div>
                          )}
                        </div>
                        <div className="mt-1.5 min-w-0 w-full">
                          <span
                            className={`block text-xs font-extrabold leading-tight truncate ${
                              isSelected ? "text-slate-900" : "text-slate-700"
                            }`}
                          >
                            {opt.label}
                          </span>
                          <span className="block text-[10px] text-slate-400 font-medium leading-tight mt-0.5 truncate">
                            {opt.desc}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Tanggal Mulai & Hingga */}
              <div className="w-full min-w-0">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700">
                    <CalendarDays className="w-3.5 h-3.5 text-sky-500" />
                    <span>Rentang Tanggal</span>
                    <span className="text-red-500">*</span>
                  </label>
                  {durationDays !== null && (
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                        durationDays > 0
                          ? "bg-sky-50 text-sky-600 border-sky-100"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      }`}
                    >
                      {durationDays} Hari Cuti
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 sm:gap-3.5 w-full min-w-0">
                  <div className="min-w-0 flex flex-col">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 truncate">
                      Mulai Dari
                    </span>
                    <div className="relative flex items-center justify-between w-full h-11 px-3 sm:px-3.5 rounded-xl bg-slate-50 border border-slate-200 focus-within:bg-white focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/15 transition-all overflow-hidden cursor-pointer">
                      <span
                        className={`text-xs sm:text-sm truncate select-none ${
                          startDate
                            ? "font-semibold text-slate-800"
                            : "font-normal text-slate-400"
                        }`}
                      >
                        {startDate ? formatDateDisplay(startDate) : "dd/mm/yyyy"}
                      </span>
                      <Calendar className="w-4 h-4 text-slate-400 shrink-0 pointer-events-none" />
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        onClick={(e) => e.currentTarget.showPicker?.()}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 [color-scheme:light]"
                        required
                      />
                    </div>
                  </div>

                  <div className="min-w-0 flex flex-col">
                    <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 truncate">
                      Hingga
                    </span>
                    <div className="relative flex items-center justify-between w-full h-11 px-3 sm:px-3.5 rounded-xl bg-slate-50 border border-slate-200 focus-within:bg-white focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-500/15 transition-all overflow-hidden cursor-pointer">
                      <span
                        className={`text-xs sm:text-sm truncate select-none ${
                          endDate
                            ? "font-semibold text-slate-800"
                            : "font-normal text-slate-400"
                        }`}
                      >
                        {endDate ? formatDateDisplay(endDate) : "dd/mm/yyyy"}
                      </span>
                      <Calendar className="w-4 h-4 text-slate-400 shrink-0 pointer-events-none" />
                      <input
                        type="date"
                        value={endDate}
                        min={startDate || undefined}
                        onChange={(e) => setEndDate(e.target.value)}
                        onClick={(e) => e.currentTarget.showPicker?.()}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 [color-scheme:light]"
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Alasan / Keterangan */}
              <div className="w-full min-w-0">
                <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                  <FileText className="w-3.5 h-3.5 text-amber-500" />
                  <span>Alasan / Keterangan</span>
                  <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Tuliskan keperluan izin, alasan cuti, atau kondisi medis..."
                  className="w-full min-w-0 max-w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-medium placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-3 focus:ring-sky-500/15 transition-all outline-hidden resize-none"
                  required
                />
              </div>

              {/* 4. Dokumen Pendukung */}
              <div className="w-full min-w-0">
                <label className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1.5">
                  <span className="flex items-center space-x-1.5">
                    <Paperclip className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Dokumen Pendukung</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-normal">
                    (opsional, maks. 5MB)
                  </span>
                </label>
                <div className="border-2 border-dashed border-slate-200 hover:border-sky-400 rounded-2xl p-3.5 text-center transition-colors bg-slate-50/60 relative w-full min-w-0 overflow-hidden">
                  <input
                    type="file"
                    accept="image/*,.pdf,.doc,.docx"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center justify-center space-y-1">
                    <UploadCloud className="w-6 h-6 text-sky-500" />
                    <span className="text-xs font-bold text-slate-700">
                      {file ? file.name : "Klik untuk memilih file dokumen"}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Format JPG, PNG, PDF, atau DOC (maks. 5MB)
                    </span>
                  </div>
                </div>

                {file && (
                  <div className="mt-2.5 flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200 w-full min-w-0">
                    <div className="flex items-center space-x-2.5 min-w-0">
                      {filePreview ? (
                        <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-200 shrink-0">
                          <img src={filePreview} alt="Preview" className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0">
                          <Paperclip className="w-4 h-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-slate-800 truncate">{file.name}</span>
                        <span className="block text-[10px] text-slate-400">
                          {(file.size / 1024).toFixed(0)} KB
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFile(null);
                        setFilePreview(null);
                      }}
                      className="w-7 h-7 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg flex items-center justify-center text-xs font-bold transition-colors cursor-pointer shrink-0 ml-2"
                      title="Hapus file"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Action Buttons */}
            <div className="p-4 sm:p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] border-t border-slate-100 bg-slate-50/80 flex items-center justify-end space-x-3 shrink-0 w-full min-w-0">
              <button
                type="button"
                disabled={createLeaveMutation.isPending}
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-200/70 transition-colors cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={createLeaveMutation.isPending}
                className="bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 active:scale-[0.98] text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md shadow-sky-500/20 transition-all flex items-center space-x-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {createLeaveMutation.isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Mengirim...</span>
                  </>
                ) : (
                  <>
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Kirim Pengajuan</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
