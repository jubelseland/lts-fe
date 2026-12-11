"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Users, HeartPulse, Headphones, Info } from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useTranslation } from "@/store/i18n-store";
import { useSubscription } from "@/lib/subscription/use-subscription";

export default function SemuaFiturPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { canOpen } = useSubscription();
  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-24">
      {/* HEADER */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 flex items-center space-x-3.5">
        <button
          onClick={() => router.push("/siswa/dashboard")}
          className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer flex-shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-slate-900 leading-tight">
          Semua Fitur
        </h1>
      </div>

      <div className="p-5 max-w-lg mx-auto w-full space-y-6">
        {/* SECTION 1: AKADEMIK & KESISWAAN */}
        <div className="space-y-3">
          <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1">
            {t("dash_menu_academic")} & {t("dash_menu_student")}
          </h2>
          <div className="bg-white rounded-[24px] p-5 shadow-sm border border-slate-100 flex gap-6">
            {/* Menu Tim */}
            <div
              className="flex flex-col items-center gap-2 cursor-pointer group"
              onClick={() => router.push("/siswa/tim")}
            >
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-500 border border-amber-100 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Users className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-slate-700">
                {t("dash_menu_team")}
              </span>
            </div>

            {/* Menu Klinik Cidera */}
            {canOpen("/siswa/cidera") && (
            <div
              className="flex flex-col items-center gap-2 cursor-pointer group"
              onClick={() => router.push("/siswa/cidera")}
            >
              <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-500 border border-red-100 flex items-center justify-center group-hover:scale-105 transition-transform">
                <HeartPulse className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-slate-700">
                {t("dash_menu_cidera")}
              </span>
            </div>
            )}
          </div>
        </div>

        {/* SECTION 2: LAYANAN & BANTUAN */}
        <div className="space-y-3">
          <h2 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1">
            {t("dash_menu_service")} & {t("dash_menu_information")}
          </h2>
          <div className="bg-white rounded-[24px] p-5 shadow-sm border border-slate-100 flex flex-wrap gap-6">
            {/* Menu Chat Admin */}
            <div
              className="flex flex-col items-center gap-2 cursor-pointer group"
              onClick={() => router.push("/siswa/chat-admin")}
            >
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-500 border border-emerald-100 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Headphones className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-slate-700">
                Chat Admin
              </span>
            </div>

            {/* Menu Profil Akademi */}
            <div
              className="flex flex-col items-center gap-2 cursor-pointer group"
              onClick={() => router.push("/siswa/profil-akademi")}
            >
              <div className="w-14 h-14 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center group-hover:scale-105 transition-transform">
                <Info className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-slate-700">
                Profil Akademi
              </span>
            </div>
          </div>
        </div>
      </div>

      <MobileDock />
    </div>
  );
}
