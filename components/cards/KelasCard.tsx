import React from "react";
import { ChevronDown, Calendar, Handshake, ShieldCheck, Users } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";

export interface CoachStaff {
  role: string;
  name: string;
  icon: "coach" | "official";
}

export interface ClassGroup {
  id: string;
  title: string;
  ageRange: string;
  totalStudents: number;
  schedule: string;
  staffs: CoachStaff[];
}

interface KelasCardProps {
  item: ClassGroup;
  isOpen: boolean;
  onToggle: (id: string) => void;
  renderActions?: React.ReactNode;
}

export function KelasCard({ item, isOpen, onToggle, renderActions }: KelasCardProps) {
  const { t } = useTranslation();

  return (
    <div
      className={`bg-white rounded-[20px] transition-all duration-200 overflow-hidden border ${
        isOpen
          ? "border-sky-300 shadow-sm ring-2 ring-sky-500/5"
          : "border-slate-200/80 hover:border-slate-300 shadow-2xs"
      }`}
    >
      {/* AKORDION HEADER (KLIK UNTUK BUKA / TUTUP) */}
      <button
        onClick={() => onToggle(item.id)}
        className={`w-full p-4 sm:p-5 text-left flex items-center justify-between transition-colors cursor-pointer ${
          isOpen ? "bg-slate-50/80 border-b border-slate-100" : "bg-white hover:bg-slate-50/50"
        }`}
      >
        <div className="flex items-center space-x-3.5 pr-2 min-w-0">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 transition-colors bg-sky-50 text-sky-600 border border-sky-100 ">
            <Users className="w-5 h-5" aria-hidden="true" />
          </div>

          <div className="flex flex-col min-w-0">
            <span className="text-sm sm:text-base font-bold text-slate-800 truncate">
              {item.title}
            </span>
            <span className="text-xs text-slate-500 font-medium mt-0.5 truncate">
              {item.ageRange}
            </span>
          </div>
        </div>

        <div
          className={`w-8 h-8 rounded-full bg-slate-100/80 flex items-center justify-center flex-shrink-0 text-slate-500 transition-transform duration-200 ${
            isOpen ? "rotate-180 bg-sky-100 text-sky-700" : ""
          }`}
        >
          <ChevronDown className="w-4 h-4" />
        </div>
      </button>

      {/* AKORDION BODY (CONTENT) - BERSIH & NON-MERIAH */}
      {isOpen && (
        <div className="p-4 sm:p-5 space-y-4 animate-in slide-in-from-top-2 fade-in duration-200">
          
          {/* INFO JADWAL & JUMLAH SISWA */}
          <div className="flex items-center justify-between text-xs bg-slate-50 p-3 rounded-xl border border-slate-100 font-medium text-slate-600">
            <div className="flex items-center space-x-1.5">
              <Calendar className="w-3.5 h-3.5 text-sky-500 flex-shrink-0" />
              <span>{t("class_routine")} <strong className="text-slate-800">{item.schedule}</strong></span>
            </div>
            <span className="text-slate-500 font-normal">{item.totalStudents} {t("class_active_students")}</span>
          </div>

          {/* DAFTAR PELATIH DAN OFFICIAL (2 KOLOM RESPONSIVE YANG SEJUK) */}
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block px-1">
              {t("class_staff_list")}
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {item.staffs.map((staff, idx) => (
                <div
                  key={idx}
                  className="bg-white border border-slate-100 p-3.5 rounded-xl flex items-start space-x-3 shadow-2xs hover:border-slate-200 transition-colors"
                >
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500 border border-slate-100">
                    {staff.icon === "official" ? (
                      <Handshake className="size-4" aria-hidden="true" />
                    ) : (
                      <ShieldCheck className="size-4" aria-hidden="true" />
                    )}
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[11px] font-medium text-slate-400 block leading-tight">
                      {staff.role}
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-slate-800 mt-0.5 truncate">
                      {staff.name}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-2 text-[11px] text-slate-400 text-center italic font-normal">
            {t("class_licensed_note")}
          </div>

          {renderActions && (
            <div className="pt-2 border-t border-slate-100 mt-2">
              {renderActions}
            </div>
          )}

        </div>
      )}
    </div>
  );
}
