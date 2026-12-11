"use client";

import {
  BarChart3,
  ClipboardCheck,
  CreditCard,
  FileText,
  LayoutGrid,
  Presentation,
  ShoppingBag,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";

interface DashboardMenuItem {
  label: string;
  icon: LucideIcon;
  color: string;
  path: string;
}

interface DashboardMenuProps {
  onNavigate: (path: string) => void;
}

function getMenuItems(t: ReturnType<typeof useTranslation>["t"]): DashboardMenuItem[] {
  return [
    { label: t("dash_menu_attendance"), icon: ClipboardCheck, color: "text-brandred-600", path: "/siswa/absensi" },
    { label: t("dash_menu_permit"), icon: FileText, color: "text-brand-600", path: "/siswa/izin" },
    { label: t("dash_menu_spp"), icon: CreditCard, color: "text-brandred-600", path: "/siswa/pembayaran" },
    { label: t("dash_menu_tournament"), icon: Trophy, color: "text-brand-600", path: "/siswa/turnamen" },
    { label: t("dash_menu_report"), icon: BarChart3, color: "text-brand-600", path: "/siswa/raport" },
    { label: t("dash_menu_class"), icon: Presentation, color: "text-brandred-600", path: "/siswa/kelas" },
    { label: t("dash_menu_merchandise"), icon: ShoppingBag, color: "text-brand-600", path: "/siswa/merchandise" },
    { label: t("dash_menu_others"), icon: LayoutGrid, color: "text-slate-500", path: "/siswa/lainnya" },
  ];
}

export function DashboardMenu({ onNavigate }: DashboardMenuProps) {
  const { t } = useTranslation();

  return (
    <div className="px-5 mb-8">
      <h3 className="text-base font-bold text-slate-800 mb-3.5">
        {t("dash_menu_title")}
      </h3>
      <div className="grid grid-cols-4 gap-y-6 gap-x-2 text-center">
        {getMenuItems(t).map((item) => {
          const Icon = item.icon;
          return (
            <button
              type="button"
              key={item.path}
              onClick={() => onNavigate(item.path)}
              className="flex flex-col items-center group cursor-pointer"
            >
              <div className="w-13 h-13 sm:w-14 sm:h-14 bg-brand-50/90 hover:bg-brand-100/80 active:scale-95 transition-all duration-150 rounded-[20px] flex items-center justify-center shadow-[0_2px_8px_rgba(43,57,144,0.07)] border border-brand-100 mb-1.5">
                <Icon
                  className={`w-6 h-6 ${item.color} transition-transform duration-200 group-hover:scale-110`}
                />
              </div>
              <span className="text-[12px] font-semibold text-slate-700 leading-tight">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
