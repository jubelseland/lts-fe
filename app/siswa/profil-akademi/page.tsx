"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  ArrowLeft,
  Shield,
  Calendar,
  UserCheck,
  MapPin,
  Phone,
  Mail,
  AtSign,
  Share2,
  ExternalLink,
  Award,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import { useSsbProfile } from "@/lib/api/home/use-home";

export default function AkademiProfilePage() {
  const router = useRouter();
  const { data: ssbProfile } = useSsbProfile();

  const academyName = ssbProfile?.name?.trim() || "Liga TopSkor";
  const academyLogo = ssbProfile?.image?.trim() || "/images/logo-lts.png";

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} disalin ke papan klip! 📋`, { duration: 1800 });
  };

  const handleOpenMap = () => {
    toast.success("Membuka Peta Lokasi Stadion Pakansari...", { duration: 2000 });
    window.open("https://www.google.com/maps/place/Stadion+Pakansari/@-6.4949291,106.8307482,17z/data=!3m1!4b1!4m6!3m5!1s0x2e69c19092657f6b:0x195ea53ba17dbb4f!8m2!3d-6.4949291!4d106.8333231!16s%2Fm%2F010hm43z?entry=ttu&g_ep=EgoyMDI2MDgwMi4wIKXMDSoASAFQAw%3D%3D", "_blank");
  };

  const handleOpenWA = (phone: string) => {
    toast.success(`Mengalihkan ke obrolan WhatsApp (${phone})...`, { duration: 2000 });
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-8 select-none font-sans">
      
      {/* STICKY TOP HEADER - CLEAN & SIMPLE */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center space-x-3.5">
          <button
            onClick={() => router.push("/siswa/dashboard")}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer"
            aria-label="Kembali ke Dashboard"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Profil Resmi Akademi
            </h1>
          </div>
        </div>
      </div>

      {/* CONTENT WRAPPER */}
      <div className="p-5 max-w-lg mx-auto w-full space-y-5">
        
        {/* HERO ACADEMY BRANDING CARD */}
        <div className="relative bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 rounded-[26px] p-6 text-white text-center shadow-sm overflow-hidden border border-slate-700/60">
          <div className="absolute -top-12 -left-12 w-40 h-40 bg-sky-500/15 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-12 -right-12 w-40 h-40 bg-emerald-500/15 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center justify-center space-y-3">
            {/* EMBLEM / LOGO AKADEMI */}
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-sky-400 via-emerald-400 to-amber-300 p-1 shadow-md flex items-center justify-center mb-1 overflow-hidden">
              <img src={academyLogo} alt={`Logo ${academyName}`} className="w-full h-full object-cover rounded-full bg-white" />
            </div>

            <div>
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold text-[11px] border border-emerald-400/30 mb-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Akademi Resmi & Terverifikasi</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white drop-shadow-xs">
                {academyName}
              </h2>
              <span className="text-xs text-slate-400 font-medium block mt-0.5">
                &ldquo;Membina Bintang Muda Sepak Bola Indonesia Sejak 2021&rdquo;
              </span>
            </div>

            {/* CHIP ID AKADEMI */}
            <div className="pt-2">
              <button
                onClick={() => handleCopy("320121001", "ID Akademi")}
                className="bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-mono text-xs px-3 py-1.5 rounded-xl border border-slate-600/70 inline-flex items-center gap-2 shadow-2xs transition-all cursor-pointer active:scale-95"
              >
                <span className="font-sans font-semibold text-slate-400">ID Akademi:</span>
                <strong className="text-sky-400 tracking-wider">320121001</strong>
              </button>
            </div>
          </div>
        </div>

        {/* MODUL 1: IDENTITAS & MANAJEMEN (GRID KARTU BERSIH) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 px-1 uppercase tracking-wider">
            <span>Identitas & Organisasi</span>
            <span>Data Pokok</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {/* Pemilik / Ketua */}
            <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-2xs flex flex-col justify-between hover:border-slate-200 transition-colors">
              <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mb-2.5 border border-sky-100/60">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-400 block">Pemilik / Ketua / CEO</span>
                <strong className="text-sm font-bold text-slate-800 mt-0.5 block truncate">Poniman</strong>
              </div>
            </div>

            {/* Tanggal Berdiri */}
            <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-2xs flex flex-col justify-between hover:border-slate-200 transition-colors">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-2.5 border border-amber-200/60">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-400 block">Tanggal Berdiri</span>
                <strong className="text-sm font-bold text-slate-800 mt-0.5 block">02 Mei 2021</strong>
              </div>
            </div>

            {/* Nama Singkatan */}
            <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-2xs flex flex-col justify-between hover:border-slate-200 transition-colors">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2.5 border border-emerald-100">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-400 block">Nama Singkatan</span>
                <strong className="text-sm font-bold text-slate-800 mt-0.5 block truncate">Gondang / JK</strong>
              </div>
            </div>

            {/* Julukan Tim */}
            <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-2xs flex flex-col justify-between hover:border-slate-200 transition-colors">
              <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mb-2.5 border border-rose-100">
                <Shield className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-400 block">Julukan Resmi</span>
                <strong className="text-sm font-bold text-slate-800 mt-0.5 block truncate">Siluman Putih</strong>
              </div>
            </div>
          </div>
        </div>

        {/* MODUL 2: FASILITAS & LOKASI LAPANGAN (HOMEBASE) */}
        <div className="space-y-2.5">
          <span className="text-xs font-semibold text-slate-400 px-1 block uppercase tracking-wider">
            Fasilitas Latihan & Homebase
          </span>

          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3.5">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0 mt-0.5 border border-sky-100">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-medium text-slate-400 uppercase block">Nama Lapangan / Stadion</span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">Stadion Pakansari</h3>
                  <p className="text-xs text-slate-500 font-normal mt-1 leading-relaxed">
                    Cibinong, Kab. Bogor • Dilengkapi rumput bertaraf Internasional, lampu penerangan malam, & fasilitas ganti pemain lengkap.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-emerald-600 font-semibold bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-100 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500" />
                Kualitas FIFA Standar
              </span>
              <button
                onClick={handleOpenMap}
                className="bg-slate-900 hover:bg-sky-600 text-white font-semibold text-xs px-4 py-2 rounded-xl shadow-2xs transition-all active:scale-95 cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>Lihat Peta</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* MODUL 3: KONTAK & KANAL MEDIA SOSIAL */}
        <div className="space-y-2.5">
          <span className="text-xs font-semibold text-slate-400 px-1 block uppercase tracking-wider">
            Kontak & Kanal Digital
          </span>

          <div className="bg-white border border-slate-100 rounded-2xl divide-y divide-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.02)] overflow-hidden">
            
            {/* Telepon 1 */}
            <div className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center space-x-3 pr-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-slate-800">0812-3456-7891</span>
                  <span className="text-[11px] text-slate-400 font-normal">Telepon Akademi 1 (Admin Pendaftaran & Info)</span>
                </div>
              </div>
              <button
                onClick={() => handleOpenWA("081234567891")}
                className="text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100/80 active:scale-95 px-3 py-1.5 rounded-xl border border-emerald-200/80 transition-all cursor-pointer flex-shrink-0 shadow-2xs"
              >
                WhatsApp
              </button>
            </div>

            {/* Telepon 2 */}
            <div className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center space-x-3 pr-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-slate-800">0812-3456-7892</span>
                  <span className="text-[11px] text-slate-400 font-normal">Telepon Akademi 2 (Keuangan & Pertandingan)</span>
                </div>
              </div>
              <button
                onClick={() => handleCopy("081234567892", "Nomor Telepon 2")}
                className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 px-3 py-1.5 rounded-xl border border-slate-200 transition-all cursor-pointer flex-shrink-0 shadow-2xs"
              >
                Salin
              </button>
            </div>

            {/* Email */}
            <div className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center space-x-3 pr-2 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#C91D2E] flex items-center justify-center flex-shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold text-slate-800 truncate">info@ligatopskor.co.id</span>
                  <span className="text-[11px] text-slate-400 font-normal">Email Resmi Liga TopSkor</span>
                </div>
              </div>
              <button
                onClick={() => handleCopy("info@ligatopskor.co.id", "Alamat Email")}
                className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 px-3 py-1.5 rounded-xl border border-slate-200 transition-all cursor-pointer flex-shrink-0 shadow-2xs"
              >
                Salin
              </button>
            </div>

            {/* Instagram & Facebook (Menggunakan ikon universal dari lucide) */}
            <div className="p-4 flex items-center justify-between bg-slate-50/40">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-700">
                  <AtSign className="w-4 h-4 text-[#C91D2E]" />
                  <span>@ligatopskor</span>
                </div>
                <div className="h-4 w-px bg-slate-200" />
                <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-700">
                  <Share2 className="w-4 h-4 text-[#C91D2E]" />
                  <span>{academyName}</span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* COPYRIGHT & VERSION FOOTER */}
        <div className="text-center pt-2 text-[11px] text-slate-400 font-normal">
          Portal {academyName} v2.0 • Hak Cipta Dilindungi 2026
        </div>

      </div>

      {/* BILAH NAVIGASI RESMI DI BAWAH */}
      <MobileDock />
    </div>
  );
}
