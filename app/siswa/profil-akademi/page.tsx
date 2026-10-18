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
  Trophy,
  Users2,
  Globe,
} from "lucide-react";
import { useSsbProfile } from "@/lib/api/home/use-home";

export default function AkademiProfilePage() {
  const router = useRouter();
  const { data: ssbProfile } = useSsbProfile();

  const rawName = ssbProfile?.name?.trim() || "";
  const academyName =
    !rawName || rawName.toLowerCase().includes("binna") ? "Liga TopSkor" : rawName;
  const academyLogo = "/images/logo-lts.png";

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} disalin ke papan klip! 📋`, { duration: 1800 });
  };

  const handleOpenMap = () => {
    toast.success("Membuka Peta Lokasi Gelora Bung Karno (GBK)...", { duration: 2000 });
    window.open(
      "https://www.google.com/maps/place/Gelora+Bung+Karno+Main+Stadium/@-6.2185698,106.8018388,17z",
      "_blank",
    );
  };

  const handleOpenWA = (phone: string) => {
    toast.success(`Mengalihkan ke WhatsApp Resmi Liga TopSkor (${phone})...`, { duration: 2000 });
    window.open(`https://wa.me/${phone.replace(/[^0-9]/g, "")}`, "_blank");
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-8 select-none font-sans">
      {/* STICKY TOP HEADER */}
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
              Profil Resmi Liga TopSkor
            </h1>
            <p className="text-[11px] text-slate-400 font-medium">
              Ekosistem Pembinaan Sepak Bola Usia Dini
            </p>
          </div>
        </div>
      </div>

      {/* CONTENT WRAPPER */}
      <div className="p-5 max-w-lg mx-auto w-full space-y-5">
        {/* HERO BRANDING CARD */}
        <div className="relative bg-gradient-to-b from-[#1E0507] via-[#2D0B0F] to-[#160305] rounded-[26px] p-6 text-white text-center shadow-lg shadow-[#C91D2E]/15 overflow-hidden border border-rose-950/60">
          <div className="absolute -top-12 -left-12 w-44 h-44 bg-[#C91D2E]/25 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-12 -right-12 w-44 h-44 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col items-center justify-center space-y-3">
            {/* EMBLEM / LOGO LIGA TOPSKOR */}
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-[#C91D2E] via-amber-400 to-rose-200 p-1 shadow-md flex items-center justify-center mb-1 overflow-hidden">
              <img
                src={academyLogo}
                alt={`Logo ${academyName}`}
                className="w-full h-full object-contain rounded-full bg-white p-1"
              />
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-rose-500/20 text-rose-200 font-semibold text-[11px] border border-rose-400/30 mb-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Kompetisi Resmi Grassroots Nasional</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white drop-shadow-xs">
                {academyName}
              </h2>
              <span className="text-xs text-rose-200/90 font-medium block mt-1 leading-relaxed">
                &ldquo;Kawah Candradimuka Sepak Bola Usia Muda Terbesar & Paling Konsisten di Indonesia&rdquo;
              </span>
            </div>

            {/* CHIP ID LIGA TOPSKOR */}
            <div className="pt-2">
              <button
                onClick={() => handleCopy("LTS-20110313", "ID Afiliasi Liga TopSkor")}
                className="bg-black/40 hover:bg-black/60 text-slate-300 font-mono text-xs px-3.5 py-1.5 rounded-xl border border-rose-800/40 inline-flex items-center gap-2 shadow-2xs transition-all cursor-pointer active:scale-95"
              >
                <span className="font-sans font-semibold text-rose-300/80">ID Afiliasi:</span>
                <strong className="text-amber-300 tracking-wider">LTS-20110313</strong>
              </button>
            </div>
          </div>
        </div>

        {/* MODUL: TENTANG & SEJARAH LIGA TOPSKOR */}
        <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#C91D2E] uppercase tracking-wider">
            <Trophy className="w-4 h-4 text-[#C91D2E]" />
            <span>Tentang Liga TopSkor</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong>Liga TopSkor (LTS)</strong> pertama kali resmi digulirkan pada <strong>13 Maret 2011</strong> atas inisiatif awak redaksi Harian TopSkor yang dipimpin oleh <strong>M. Yusuf Kurniawan (Bung Yuke)</strong>. Dirancang dengan format kompetisi liga berdurasi panjang, LTS hadir sebagai wadah pembinaan berjenjang untuk melahirkan generasi pesepak bola berkarakter, disiplin, dan berdaya saing internasional.
          </p>

          <div className="pt-2 border-t border-slate-100">
            <span className="text-[11px] font-bold text-slate-400 block mb-2 uppercase tracking-wide">
              ⭐ Kawah Pencetak Bintang Timnas Indonesia
            </span>
            <div className="flex flex-wrap gap-1.5">
              {[
                "Muhammad Ferarri",
                "Syahrian Abimanyu",
                "Bagus Kahfi",
                "Bagas Kaffa",
                "Ronaldo Kwateh",
                "Arkhan Fikri",
                "Dony Tri Pamungkas",
                "Kadek Arel",
                "Beckham Putra",
                "Zahaby Gholy",
              ].map((player) => (
                <span
                  key={player}
                  className="rounded-lg bg-rose-50 border border-rose-100 px-2 py-0.5 text-[10px] font-bold text-[#C91D2E]"
                >
                  {player}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* MODUL 1: IDENTITAS & ORGANISASI (GRID KARTU BERSIH) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 px-1 uppercase tracking-wider">
            <span>Identitas & Organisasi</span>
            <span>Data Pokok</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {/* Pemilik / Direktur */}
            <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-2xs flex flex-col justify-between hover:border-slate-200 transition-colors">
              <div className="w-8 h-8 rounded-xl bg-rose-50 text-[#C91D2E] flex items-center justify-center mb-2.5 border border-rose-100">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-400 block">
                  Inisiator & Direktur
                </span>
                <strong className="text-sm font-bold text-slate-800 mt-0.5 block truncate">
                  M. Yusuf Kurniawan
                </strong>
                <span className="text-[10px] text-slate-400 font-medium">Bung Yuke</span>
              </div>
            </div>

            {/* Tanggal Berdiri */}
            <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-2xs flex flex-col justify-between hover:border-slate-200 transition-colors">
              <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-2.5 border border-amber-200/60">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-400 block">
                  Tanggal Berdiri
                </span>
                <strong className="text-sm font-bold text-slate-800 mt-0.5 block">
                  13 Maret 2011
                </strong>
                <span className="text-[10px] text-slate-400 font-medium">Harian TopSkor</span>
              </div>
            </div>

            {/* Nama Singkatan */}
            <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-2xs flex flex-col justify-between hover:border-slate-200 transition-colors">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2.5 border border-emerald-100">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-400 block">
                  Nama Singkatan
                </span>
                <strong className="text-sm font-bold text-slate-800 mt-0.5 block truncate">
                  LTS (Liga TopSkor)
                </strong>
                <span className="text-[10px] text-slate-400 font-medium">Grassroots League</span>
              </div>
            </div>

            {/* Kelompok Usia */}
            <div className="bg-white border border-slate-100 p-4 rounded-2xl shadow-2xs flex flex-col justify-between hover:border-slate-200 transition-colors">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2.5 border border-blue-100">
                <Users2 className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] font-medium text-slate-400 block">
                  Kelompok Usia
                </span>
                <strong className="text-sm font-bold text-slate-800 mt-0.5 block truncate">
                  U-12 s/d U-18
                </strong>
                <span className="text-[10px] text-slate-400 font-medium">& Seri Nasional</span>
              </div>
            </div>
          </div>
        </div>

        {/* MODUL 2: FASILITAS & VENUE KOMPETISI */}
        <div className="space-y-2.5">
          <span className="text-xs font-semibold text-slate-400 px-1 block uppercase tracking-wider">
            Venue & Fasilitas Pertandingan
          </span>

          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3.5">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 text-[#C91D2E] flex items-center justify-center flex-shrink-0 mt-0.5 border border-rose-100">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[11px] font-medium text-slate-400 uppercase block">
                    Venue Sentra Pertandingan
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">
                    Kompleks Gelora Bung Karno (GBK)
                  </h3>
                  <p className="text-xs text-slate-500 font-normal mt-1 leading-relaxed">
                    Senayan, Jakarta Pusat • Stadion Madya, Lapangan A/B/C, dan venue regional berstandar nasional dengan rumput alami dan sintetis berlisensi FIFA.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-emerald-600 font-semibold bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-100 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500" />
                Standar Regulasi PSSI & FIFA
              </span>
              <button
                onClick={handleOpenMap}
                className="bg-slate-900 hover:bg-[#C91D2E] text-white font-semibold text-xs px-4 py-2 rounded-xl shadow-2xs transition-all active:scale-95 cursor-pointer inline-flex items-center gap-1.5"
              >
                <span>Lihat Peta</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* MODUL 3: KONTAK & KANAL MEDIA DIGITAL */}
        <div className="space-y-2.5">
          <span className="text-xs font-semibold text-slate-400 px-1 block uppercase tracking-wider">
            Kontak & Sekretariat Resmi
          </span>

          <div className="bg-white border border-slate-100 rounded-2xl divide-y divide-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.02)] overflow-hidden">
            {/* WhatsApp Pendaftaran */}
            <div className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center space-x-3 pr-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-slate-800">0812-1111-2011</span>
                  <span className="text-[11px] text-slate-400 font-normal">
                    Admin Pendaftaran & Regulasi Liga TopSkor
                  </span>
                </div>
              </div>
              <button
                onClick={() => handleOpenWA("081211112011")}
                className="text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100/80 active:scale-95 px-3 py-1.5 rounded-xl border border-emerald-200/80 transition-all cursor-pointer flex-shrink-0 shadow-2xs"
              >
                WhatsApp
              </button>
            </div>

            {/* Telepon Sekretariat */}
            <div className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center space-x-3 pr-2">
                <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center flex-shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-slate-800">0812-1111-2012</span>
                  <span className="text-[11px] text-slate-400 font-normal">
                    Sekretariat & Verifikasi Data Pemain
                  </span>
                </div>
              </div>
              <button
                onClick={() => handleCopy("081211112012", "Nomor Sekretariat")}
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
                  <span className="text-xs font-bold text-slate-800 truncate">
                    info@ligatopskor.co.id
                  </span>
                  <span className="text-[11px] text-slate-400 font-normal">
                    Email Resmi Liga TopSkor
                  </span>
                </div>
              </div>
              <button
                onClick={() => handleCopy("info@ligatopskor.co.id", "Alamat Email")}
                className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 px-3 py-1.5 rounded-xl border border-slate-200 transition-all cursor-pointer flex-shrink-0 shadow-2xs"
              >
                Salin
              </button>
            </div>

            {/* Website & Media Sosial */}
            <div className="p-4 flex items-center justify-between bg-slate-50/40">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-700">
                  <AtSign className="w-4 h-4 text-[#C91D2E]" />
                  <span>@ligatopskor</span>
                </div>
                <div className="h-4 w-px bg-slate-200" />
                <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-700">
                  <Globe className="w-4 h-4 text-[#C91D2E]" />
                  <span>ligatopskor.co.id</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* COPYRIGHT & VERSION FOOTER */}
        <div className="text-center pt-2 text-[11px] text-slate-400 font-normal">
          Portal Resmi {academyName} v2.0 • Hak Cipta Dilindungi 2026
        </div>
      </div>

      {/* BILAH NAVIGASI RESMI DI BAWAH */}
      <MobileDock />
    </div>
  );
}
