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
  ExternalLink,
  Award,
  CheckCircle2,
} from "lucide-react";
import { useAdminContacts, useSsbProfile } from "@/lib/api/home/use-home";
import { formatPhoneDisplay, toWhatsAppNumber } from "@/lib/text/phone";

function textOrNull(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function formatFoundedDate(value?: string | null) {
  const raw = textOrNull(value);
  if (!raw) return null;
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    : new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
}

export default function AkademiProfilePage() {
  const router = useRouter();
  const { data: ssbProfile } = useSsbProfile();
  const { data: adminContacts } = useAdminContacts();

  const academy = ssbProfile?.academy;
  const address = ssbProfile?.address;

  const academyName = ssbProfile?.name?.trim() || "Liga Top Skor";
  const academyLogo = ssbProfile?.image?.trim() || "/images/logo-lts-emblem.png";
  const academyId = textOrNull(academy?.id);
  const academyDescription = textOrNull(academy?.description);
  const email = textOrNull(address?.email);

  const identityCards = [
    {
      key: "owner",
      label: "Pemilik / Ketua / CEO",
      value: textOrNull(academy?.owner_name),
      icon: UserCheck,
      tone: "bg-sky-50 text-sky-600 border-sky-100/60",
    },
    {
      key: "founded",
      label: "Tanggal Berdiri",
      value: formatFoundedDate(academy?.founded_at),
      icon: Calendar,
      tone: "bg-amber-50 text-amber-600 border-amber-200/60",
    },
    {
      key: "short",
      label: "Nama Singkatan",
      value: textOrNull(academy?.short_name),
      icon: Award,
      tone: "bg-emerald-50 text-emerald-600 border-emerald-100",
    },
    {
      key: "nickname",
      label: "Julukan Resmi",
      value: textOrNull(academy?.official_nickname),
      icon: Shield,
      tone: "bg-rose-50 text-rose-600 border-rose-100",
    },
  ];

  const regionLine = [address?.district, address?.city, address?.province, address?.postal_code]
    .map((part) => textOrNull(part))
    .filter(Boolean)
    .join(", ");
  const fullAddress = textOrNull(address?.full);
  const hasAddress = Boolean(fullAddress || regionLine);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} disalin`, { duration: 1800 });
  };

  const handleOpenMap = () => {
    const query = [fullAddress, regionLine].filter(Boolean).join(", ");
    if (!query) return;
    window.open(
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const handleOpenWA = (number: string) => {
    const wa = toWhatsAppNumber(number);
    if (!wa) return;
    window.open(`https://wa.me/${wa}`, "_blank", "noopener,noreferrer");
  };

  const contacts = adminContacts ?? [];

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
              {/* eslint-disable-next-line @next/next/no-img-element */}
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
              {academyDescription ? (
                <span className="text-xs text-slate-400 font-medium block mt-0.5">
                  &ldquo;{academyDescription}&rdquo;
                </span>
              ) : null}
            </div>

            {/* CHIP ID AKADEMI */}
            {academyId ? (
              <div className="pt-2">
                <button
                  onClick={() => handleCopy(academyId, "ID Akademi")}
                  className="bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-mono text-xs px-3 py-1.5 rounded-xl border border-slate-600/70 inline-flex items-center gap-2 shadow-2xs transition-all cursor-pointer active:scale-95"
                >
                  <span className="font-sans font-semibold text-slate-400">ID Akademi:</span>
                  <strong className="text-sky-400 tracking-wider">{academyId}</strong>
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {/* MODUL 1: IDENTITAS & MANAJEMEN (GRID KARTU BERSIH) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 px-1 uppercase tracking-wider">
            <span>Identitas & Organisasi</span>
            <span>Data Pokok</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {identityCards.map(({ key, label, value, icon: Icon, tone }) => (
              <div
                key={key}
                className="bg-white border border-slate-100 p-4 rounded-2xl shadow-2xs flex flex-col justify-between hover:border-slate-200 transition-colors"
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-2.5 border ${tone}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[11px] font-medium text-slate-400 block">{label}</span>
                  <strong className="text-sm font-bold text-slate-800 mt-0.5 block truncate">
                    {value ?? "-"}
                  </strong>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* MODUL 2: ALAMAT UTAMA */}
        {hasAddress ? (
          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-slate-400 px-1 block uppercase tracking-wider">
              Alamat Utama
            </span>

            <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-[0_2px_12px_rgba(0,0,0,0.02)] space-y-3.5">
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0 mt-0.5 border border-sky-100">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-medium text-slate-400 uppercase block">Alamat Lengkap</span>
                  {fullAddress ? (
                    <h3 className="text-base font-bold text-slate-900 mt-0.5 leading-snug">{fullAddress}</h3>
                  ) : null}
                  {regionLine ? (
                    <p className="text-xs text-slate-500 font-normal mt-1 leading-relaxed">{regionLine}</p>
                  ) : null}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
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
        ) : null}

        {/* MODUL 3: KONTAK */}
        {contacts.length > 0 || email ? (
          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-slate-400 px-1 block uppercase tracking-wider">
              Kontak Akademi
            </span>

            <div className="bg-white border border-slate-100 rounded-2xl divide-y divide-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.02)] overflow-hidden">
              {contacts.map((contact, index) => (
                <div
                  key={`${contact.number}-${index}`}
                  className="p-4 flex items-center justify-between gap-2 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center space-x-3 pr-2 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-bold text-slate-800">
                        {formatPhoneDisplay(contact.number)}
                      </span>
                      <span className="text-[11px] text-slate-400 font-normal truncate">
                        {contact.name?.trim() || "Kontak Admin"}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => handleCopy(contact.number, "Nomor telepon")}
                      className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 px-3 py-1.5 rounded-xl border border-slate-200 transition-all cursor-pointer shadow-2xs"
                    >
                      Salin
                    </button>
                    <button
                      onClick={() => handleOpenWA(contact.number)}
                      className="text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100/80 active:scale-95 px-3 py-1.5 rounded-xl border border-emerald-200/80 transition-all cursor-pointer shadow-2xs"
                    >
                      WhatsApp
                    </button>
                  </div>
                </div>
              ))}

              {email ? (
                <div className="p-4 flex items-center justify-between hover:bg-slate-50/70 transition-colors">
                  <div className="flex items-center space-x-3 pr-2 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-bold text-slate-800 truncate">{email}</span>
                      <span className="text-[11px] text-slate-400 font-normal">Email Resmi Akademi</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleCopy(email, "Alamat email")}
                    className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 px-3 py-1.5 rounded-xl border border-slate-200 transition-all cursor-pointer flex-shrink-0 shadow-2xs"
                  >
                    Salin
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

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
