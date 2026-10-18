"use client";

import React from "react";
import { Mail, MapPin, Pencil, Phone } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import type { CoachAccountData } from "../_utils/types";

interface ContactCardProps {
  isStaff: boolean;
  coachData: CoachAccountData;
  onEdit: () => void;
}

export function ContactCard({ isStaff, coachData, onEdit }: ContactCardProps) {
  const { t } = useTranslation();

  return (
    <div className="bg-white rounded-[24px] border border-slate-100 p-5 shadow-[0_4px_18px_rgba(0,0,0,0.04)] hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
        <div className="flex items-center space-x-2.5">
          <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center border border-sky-100/80 shadow-xs flex-shrink-0">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-800 tracking-tight">
              Kontak & Alamat
            </h3>
            <span className="text-[10px] font-semibold text-slate-400">
              Email, Nomor Telepon, & Alamat Domisili
            </span>
          </div>
        </div>
        <button
          onClick={onEdit}
          className="text-xs font-bold text-sky-500 hover:text-sky-700 flex items-center space-x-1 py-1 px-2.5 rounded-lg hover:bg-sky-50 transition-colors cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5 mr-1" />
          <span>{t("profile_edit")}</span>
        </button>
      </div>

      <div className="space-y-3.5 text-xs">
        {isStaff && coachData.griisId && coachData.griisId !== "-" && (
          <div className="bg-slate-50/60 p-2.5 rounded-lg border border-slate-100">
            <span className="text-[10px] font-semibold text-slate-400 block">
              ID Pegawai / NIP
            </span>
            <span className="font-bold text-slate-800 text-xs">
              {coachData.griisId}
            </span>
          </div>
        )}
        {isStaff && coachData.joinDate && coachData.joinDate !== "-" && (
          <div className="bg-slate-50/60 p-2.5 rounded-lg border border-slate-100">
            <span className="text-[10px] font-semibold text-slate-400 block">
              Tanggal Bergabung
            </span>
            <span className="font-bold text-slate-800 text-xs">
              {coachData.joinDate}
            </span>
          </div>
        )}

        <div className="flex items-center space-x-3 pt-1">
          <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center flex-shrink-0">
            <Mail className="w-4 h-4" />
          </div>
          <div className="flex-1">
            <span className="text-[11px] text-slate-400 font-medium block">Email</span>
            <span className="font-bold text-slate-800 break-all">
              {coachData.email}
            </span>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <Phone className="w-4 h-4" />
          </div>
          <div className="flex-1">
            <span className="text-[11px] text-slate-400 font-medium block">
              Nomor Telepon / WhatsApp
            </span>
            <span className="font-bold text-slate-800">{coachData.phone}</span>
          </div>
        </div>

        <div className="flex items-start space-x-3 pt-1 border-t border-slate-100">
          <div className="w-8 h-8 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center flex-shrink-0 mt-0.5">
            <MapPin className="w-4 h-4" />
          </div>
          <div className="flex-1">
            <span className="text-[11px] text-slate-400 font-medium block">
              {t("profile_address")}
            </span>
            <span className="font-semibold text-slate-700 leading-relaxed text-xs block mt-0.5">
              {coachData.address}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
