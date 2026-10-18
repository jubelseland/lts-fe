"use client";

import React, { useState } from "react";
import { ArrowLeft, Headphones, ChevronDown, Phone, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useSectionBack } from "@/lib/nav/use-section-back";

interface AdminContact {
  id: string;
  name: string;
  phoneDisplay: string;
  waNumber: string;
}

function WhatsAppIcon({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M19.05 4.91A9.82 9.82 0 0 0 12.04 2C6.58 2 2.14 6.44 2.14 11.9c0 1.75.46 3.45 1.32 4.95L2 22l5.3-1.39a9.87 9.87 0 0 0 4.74 1.21h.01c5.46 0 9.9-4.44 9.9-9.9 0-2.65-1.03-5.14-2.9-7.01Zm-7.01 15.24h-.01a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.14.82.84-3.06-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.42 5.83c0 4.55-3.7 8.25-8.24 8.25Zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.12-.17.25-.64.8-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.39-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.17-.48-.29Z" />
    </svg>
  );
}

const ADMIN_CONTACTS: AdminContact[] = [
  {
    id: "admin-1",
    name: "Admin 1",
    phoneDisplay: "0811-1111-1111",
    waNumber: "628111111111",
  },
  {
    id: "admin-2",
    name: "Admin 2",
    phoneDisplay: "0822-2222-2222",
    waNumber: "628222222222",
  },
  {
    id: "admin-3",
    name: "Admin 3",
    phoneDisplay: "0833-3333-3333",
    waNumber: "628333333333",
  },
];

export default function ChatAdminPage() {
  const { goBack } = useSectionBack();
  const [selectedAdminId, setSelectedAdminId] = useState<string>(ADMIN_CONTACTS[0].id);
  const [isCopied, setIsCopied] = useState(false);

  const selectedAdmin =
    ADMIN_CONTACTS.find((admin) => admin.id === selectedAdminId) || ADMIN_CONTACTS[0];

  // Fungsi untuk menyalin nomor WhatsApp
  const handleCopyNumber = () => {
    if (!selectedAdmin) return;
    navigator.clipboard.writeText(selectedAdmin.phoneDisplay);
    setIsCopied(true);
    toast.success(`Nomor ${selectedAdmin.name} disalin! 📋`, { duration: 1800 });
    setTimeout(() => setIsCopied(false), 2000);
  };

  // Fungsi untuk membuka WhatsApp sesuai dropdown yang dipilih
  const handleOpenWhatsApp = () => {
    if (!selectedAdmin) return;
    const text = encodeURIComponent(
      `Halo ${selectedAdmin.name}, saya siswa/wali siswa Liga TopSkor ingin bertanya...`
    );
    toast.success(`Menghubungkan ke WhatsApp ${selectedAdmin.name}...`, { duration: 2000 });
    window.open(`https://wa.me/${selectedAdmin.waNumber}?text=${text}`, "_blank");
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-8">
      {/* HEADER */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 flex items-center space-x-3.5">
        <button
          onClick={goBack}
          className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer shrink-0"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-slate-900 leading-tight">
          Pusat Bantuan
        </h1>
      </div>

      <div className="p-5 max-w-lg mx-auto w-full mt-4">
        {/* CARD UTAMA */}
        <div className="bg-white rounded-[32px] p-6 sm:p-8 shadow-sm border border-slate-100 flex flex-col items-center text-center relative overflow-hidden">
          {/* Ornamen Latar Belakang */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-rose-50 rounded-full blur-3xl opacity-60 pointer-events-none"></div>
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-emerald-50 rounded-full blur-3xl opacity-60 pointer-events-none"></div>

          {/* Ikon Headset / Pusat Bantuan */}
          <div className="relative z-10 w-24 h-24 bg-gradient-to-br from-rose-50 to-emerald-50 rounded-full flex items-center justify-center mb-6 shadow-inner border border-white">
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm">
              <Headphones className="w-8 h-8 text-[#C91D2E]" />
            </div>
          </div>

          {/* Judul & Deskripsi */}
          <h2 className="relative z-10 text-xl font-black text-slate-900 mb-2 tracking-tight">
            Layanan Admin<br />Liga TopSkor
          </h2>
          <p className="relative z-10 text-xs sm:text-sm text-slate-500 leading-relaxed mb-6 px-1">
            Pilih kontak admin di bawah ini untuk tersambung langsung melalui <strong>WhatsApp resmi Liga TopSkor</strong>.
          </p>

          {/* DROPDOWN PILIHAN ADMIN DENGAN LABEL NOMOR WA */}
          <div className="relative z-10 w-full mb-5 text-left">
            <label className="block text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-600" />
              <span>Pilih Kontak Admin</span>
            </label>

            <div className="relative">
              <select
                value={selectedAdminId}
                onChange={(e) => setSelectedAdminId(e.target.value)}
                className="w-full appearance-none bg-slate-50 border border-slate-200 hover:border-slate-300 focus:border-emerald-500 focus:bg-white focus:ring-3 focus:ring-emerald-500/15 rounded-2xl px-4 py-3.5 text-xs sm:text-sm font-semibold text-slate-800 pr-10 transition-all outline-hidden cursor-pointer"
              >
                {ADMIN_CONTACTS.map((admin) => (
                  <option key={admin.id} value={admin.id}>
                    {admin.name} - {admin.phoneDisplay}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400">
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>

            {/* DETAIL KARTU ADMIN TERPILIH */}
            {selectedAdmin && (
              <div className="mt-3 bg-emerald-50/70 border border-emerald-100 rounded-2xl p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[11px] font-bold text-emerald-800 tracking-wide uppercase">
                      {selectedAdmin.name}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-slate-800 mt-1 font-mono">
                    {selectedAdmin.phoneDisplay}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyNumber}
                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-100/60 active:scale-95 border border-emerald-200 text-emerald-700 text-[11px] font-bold flex items-center gap-1 transition-all shadow-2xs shrink-0 cursor-pointer"
                  title="Salin Nomor WhatsApp"
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Salin</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* TOMBOL WHATSAPP */}
          <button
            onClick={handleOpenWhatsApp}
            className="relative z-10 w-full bg-[#25D366] hover:bg-[#1DA851] text-white font-bold py-3.5 sm:py-4 rounded-2xl flex items-center justify-center gap-2.5 transition-all active:scale-95 shadow-lg shadow-[#25D366]/30 text-sm sm:text-base cursor-pointer"
          >
            <WhatsAppIcon className="w-5 h-5" />
            <span>Hubungi via WhatsApp</span>
          </button>

          {/* Jam Operasional */}
          <div className="relative z-10 mt-6 pt-5 border-t border-slate-100 w-full">
            <span className="text-[11px] font-medium text-slate-400">
              Jam operasional Admin: Senin - Jumat (08:00 - 17:00 WIB)
            </span>
          </div>
        </div>
      </div>

      <MobileDock />
    </div>
  );
}
