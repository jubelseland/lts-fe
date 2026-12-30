"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  Briefcase,
  MapPin,
  Users,
  Loader2,
  CheckCircle2,
  User,
  Phone,
  Heart,
  ShieldCheck,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { useModalScrollLock } from "@/lib/hooks/use-modal-scroll-lock";

export interface GuardianFormData {
  guardianId: string | number;
  name?: string;
  relation?: string;
  occupation: string;
  address: string;
  phone?: string;
}

interface EditGuardianModalProps {
  isOpen: boolean;
  onClose: () => void;
  guardians: any[];
  initialGuardianId?: string | number;
  onSave: (
    guardianId: string | number,
    data: { occupation: string; address: string; name?: string; phone?: string }
  ) => Promise<void> | void;
}

export function EditGuardianModal({
  isOpen,
  onClose,
  guardians,
  initialGuardianId,
  onSave,
}: EditGuardianModalProps) {
  const { t } = useTranslation();
  useModalScrollLock(isOpen);

  // Pastikan daftar wali selalu valid dan tidak pernah kosong
  const effectiveGuardiansList = useMemo(() => {
    if (Array.isArray(guardians) && guardians.length > 0) {
      return guardians;
    }
    return [
      {
        id: "new-father",
        name: "",
        relation: "Ayah",
        occupation: "",
        address: "",
        phone: "",
      },
      {
        id: "new-mother",
        name: "",
        relation: "Ibu",
        occupation: "",
        address: "",
        phone: "",
      },
    ];
  }, [guardians]);

  const [selectedGuardianId, setSelectedGuardianId] = useState<string | number>("");
  const [formData, setFormData] = useState<{
    name: string;
    relation: string;
    occupation: string;
    address: string;
    phone: string;
  }>({
    name: "",
    relation: "",
    occupation: "",
    address: "",
    phone: "",
  });

  const [isLoading, setIsLoading] = useState(false);

  // Initialize or update selected guardian when opened
  useEffect(() => {
    if (isOpen) {
      const activeId =
        initialGuardianId ||
        (effectiveGuardiansList.length > 0 ? effectiveGuardiansList[0].id : "new-father");

      setSelectedGuardianId(activeId);

      const guardian =
        effectiveGuardiansList.find((g) => String(g.id) === String(activeId)) ||
        effectiveGuardiansList[0];

      if (guardian) {
        setFormData({
          name: guardian.name || guardian.nama || "",
          relation: guardian.relation || guardian.hubungan || "Orang Tua / Wali",
          occupation: guardian.occupation || guardian.pekerjaan || "",
          address: guardian.address || guardian.alamat || "",
          phone: guardian.phone || guardian.telepon || guardian.no_hp || "",
        });
      }
    }
  }, [isOpen, initialGuardianId, effectiveGuardiansList]);

  // When dropdown/tab of guardian changes
  const handleSelectGuardian = (id: string | number) => {
    setSelectedGuardianId(id);
    const guardian = effectiveGuardiansList.find((g) => String(g.id) === String(id));
    if (guardian) {
      setFormData({
        name: guardian.name || guardian.nama || "",
        relation: guardian.relation || guardian.hubungan || "Orang Tua / Wali",
        occupation: guardian.occupation || guardian.pekerjaan || "",
        address: guardian.address || guardian.alamat || "",
        phone: guardian.phone || guardian.telepon || guardian.no_hp || "",
      });
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeId = selectedGuardianId || (effectiveGuardiansList[0]?.id ?? "new-father");

    setIsLoading(true);
    try {
      await onSave(activeId, {
        occupation: formData.occupation,
        address: formData.address,
        name: formData.name,
        phone: formData.phone,
      });
      onClose();
    } catch (error) {
      // Keep the form open so the typed data is not lost; the page shows the error toast.
      console.error("Gagal memperbarui data wali:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-guardian-modal-title"
      data-no-pull-refresh="true"
      className="fixed inset-0 z-[80] flex justify-center pointer-events-auto overflow-x-hidden touch-none"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200 touch-none overscroll-none"
        onClick={onClose}
        onTouchMove={(e) => e.preventDefault()}
      />

      {/* PWA Shell Container: aligns with max-w-md */}
      <div className="relative w-full max-w-md h-full flex flex-col justify-end pointer-events-none z-10 overflow-x-hidden">
        <div
          className="bg-white w-full max-w-full rounded-t-[32px] overflow-hidden shadow-[0_-8px_32px_rgba(0,0,0,0.2)] border-t border-slate-100 max-h-[90dvh] flex flex-col pointer-events-auto animate-in slide-in-from-bottom duration-250 text-slate-800"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Drag Handle Bar */}
          <div className="w-12 h-1.5 bg-slate-200 hover:bg-slate-300 rounded-full mx-auto mt-3 shrink-0" />

          {/* Modal Header */}
          <div className="px-5 pt-3.5 pb-3.5 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white min-w-0">
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0 shadow-xs">
                <Users className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 id="edit-guardian-modal-title" className="text-base font-extrabold text-slate-800 tracking-tight truncate">
                  Edit Data Orang Tua / Wali
                </h2>
                <p className="text-xs text-slate-400 font-medium truncate">
                  Perbarui identitas, pekerjaan, dan alamat wali siswa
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

          {/* Modal Form */}
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden w-full max-w-full min-w-0">
            <div className="overflow-y-auto overflow-x-hidden px-5 py-4 space-y-4 flex-1 w-full max-w-full touch-pan-y overscroll-contain min-w-0">
              {/* Status Wali Tunggal jika hanya ada 1 wali */}
              {effectiveGuardiansList.length === 1 && (
                <div className="flex items-center space-x-2.5 bg-amber-50/80 border border-amber-200/60 px-3.5 py-2.5 rounded-xl text-xs text-amber-900">
                  <User className="w-4 h-4 text-amber-600 shrink-0" />
                  <div>
                    <span className="font-extrabold">
                      {formData.relation.toLowerCase().includes("ibu") ? "Data Ibu" : "Data Ayah / Wali"}
                    </span>
                    {formData.name && <span className="ml-1 text-slate-600 font-medium">({formData.name})</span>}
                  </div>
                </div>
              )}

              {/* Pilihan Wali Jika Lebih Dari 1 */}
              {effectiveGuardiansList.length > 1 && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Pilih Data Orang Tua yang Diedit:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {effectiveGuardiansList.map((g) => {
                      const isSel = String(g.id) === String(selectedGuardianId);
                      const relStr = String(g?.relation || "").toLowerCase();
                      let label = "Wali";
                      let IconComponent = ShieldCheck;
                      if (relStr.includes("ibu") || relStr.includes("mother")) {
                        label = "Ibu";
                        IconComponent = Heart;
                      } else if (relStr.includes("ayah") || relStr.includes("father") || relStr.includes("bapak")) {
                        label = "Ayah";
                        IconComponent = User;
                      } else if (g.relation) {
                        label = g.relation;
                      }

                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => handleSelectGuardian(g.id)}
                          className={`flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                            isSel
                              ? "bg-amber-500 text-white border-amber-500 shadow-sm shadow-amber-500/20"
                              : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          <IconComponent className={`w-4 h-4 shrink-0 ${isSel ? "text-white" : "text-amber-500"}`} />
                          <span>{label}</span>
                          {g.name && (
                            <span className={`text-[11px] truncate max-w-[80px] ${isSel ? "text-amber-100" : "text-slate-400 font-normal"}`}>
                              ({g.name.split(" ")[0]})
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Input Nama Orang Tua / Wali (SELALU MUNCUL, TIDAK AKAN HILANG JIKA DIHAPUS SEMUA) */}
              <div>
                <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                  <User className="w-3.5 h-3.5 text-sky-500" />
                  <span>Nama Orang Tua / Wali</span>
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Contoh: Nama Lengkap Ayah / Ibu / Wali"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 transition-all outline-hidden"
                />
              </div>

              {/* Input Pekerjaan (Occupation) */}
              <div>
                <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-amber-500" />
                  <span>Pekerjaan Orang Tua / Wali</span>
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.occupation}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, occupation: e.target.value }))
                  }
                  placeholder="Contoh: Guru, Karyawan Swasta, Wiraswasta"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 transition-all outline-hidden"
                />
              </div>

              {/* Input No. Telepon / HP */}
              <div>
                <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Nomor Telepon / WhatsApp Wali</span>
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  placeholder="Contoh: 08123456789"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 transition-all outline-hidden"
                />
              </div>

              {/* Input Alamat Wali (Address) */}
              <div>
                <label className="flex items-center space-x-1.5 text-xs font-bold text-slate-700 mb-1.5">
                  <MapPin className="w-3.5 h-3.5 text-orange-500" />
                  <span>Alamat Tempat Tinggal Wali</span>
                  <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={formData.address}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, address: e.target.value }))
                  }
                  placeholder="Alamat lengkap tempat tinggal orang tua / wali..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold placeholder:text-slate-400 focus:bg-white focus:border-amber-500 focus:ring-3 focus:ring-amber-500/15 transition-all outline-hidden resize-none"
                />
              </div>

              {/* Bottom breathing room spacer for smooth WebKit scrolling */}
              <div className="h-6 shrink-0" aria-hidden="true" />
            </div>

            {/* Modal Footer Actions */}
            <div className="p-4 sm:p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] border-t border-slate-100 bg-slate-50/90 flex items-center gap-3 shrink-0">
              <button
                type="button"
                disabled={isLoading}
                onClick={onClose}
                className="flex-1 h-11 rounded-xl text-xs sm:text-sm font-bold text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-2 h-11 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 active:scale-[0.98] text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-amber-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Simpan Perubahan</span>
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
