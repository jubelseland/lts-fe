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
  bgColor: string;
  borderColor: string;
  path: string;
}

interface DashboardMenuProps {
  onNavigate: (path: string) => void;
}

function getMenuItems(t: ReturnType<typeof useTranslation>["t"]): DashboardMenuItem[] {
  return [
    {
      label: t("dash_menu_attendance"),
      icon: ClipboardCheck,
      color: "text-orange-600",
      bgColor: "bg-orange-50 hover:bg-orange-100/80",
      borderColor: "border-orange-200/70",
      path: "/siswa/absensi",
    },
    {
      label: t("dash_menu_permit"),
      icon: FileText,
      color: "text-blue-600",
      bgColor: "bg-blue-50 hover:bg-blue-100/80",
      borderColor: "border-blue-200/70",
      path: "/siswa/izin",
    },
    {
      label: t("dash_menu_spp"),
      icon: CreditCard,
      color: "text-sky-600",
      bgColor: "bg-sky-50 hover:bg-sky-100/80",
      borderColor: "border-sky-200/70",
      path: "/siswa/pembayaran",
    },
    {
      label: t("dash_menu_tournament"),
      icon: Trophy,
      color: "text-amber-600",
      bgColor: "bg-amber-50 hover:bg-amber-100/80",
      borderColor: "border-amber-200/70",
      path: "/siswa/turnamen",
    },
    {
      label: t("dash_menu_report"),
      icon: BarChart3,
      color: "text-emerald-600",
      bgColor: "bg-emerald-50 hover:bg-emerald-100/80",
      borderColor: "border-emerald-200/70",
      path: "/siswa/raport",
    },
    {
      label: t("dash_menu_class"),
      icon: Presentation,
      color: "text-rose-600",
      bgColor: "bg-rose-50 hover:bg-rose-100/80",
      borderColor: "border-rose-200/70",
      path: "/siswa/kelas",
    },
    {
      label: t("dash_menu_merchandise"),
      icon: ShoppingBag,
      color: "text-purple-600",
      bgColor: "bg-purple-50 hover:bg-purple-100/80",
      borderColor: "border-purple-200/70",
      path: "/siswa/merchandise",
    },
    {
      label: t("dash_menu_others"),
      icon: LayoutGrid,
      color: "text-slate-600",
      bgColor: "bg-slate-100 hover:bg-slate-200/80",
      borderColor: "border-slate-200",
      path: "/siswa/lainnya",
    },
  ];
}

export function DashboardMenu({ onNavigate }: DashboardMenuProps) {
  const { t } = useTranslation();

  return (
    <section className="px-5 mb-8" aria-label={t("dash_menu_title")}>
      <div className="w-full rounded-[20px] border border-[#E4E4E7] bg-white p-4.5 sm:p-5 shadow-[0_4px_16px_rgba(24,24,27,0.04)]">
        <h3 className="text-base font-bold text-[#27272A] mb-4">
          {t("dash_menu_title")}
        </h3>
        <div className="grid grid-cols-4 gap-y-5 gap-x-2 text-center">
          {getMenuItems(t).map((item) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                key={item.path}
                onClick={() => onNavigate(item.path)}
                className="flex flex-col items-center group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40 rounded-xl"
              >
                <div
                  className={`w-13 h-13 sm:w-14 sm:h-14 ${item.bgColor} active:scale-95 transition-all duration-150 rounded-[20px] flex items-center justify-center border ${item.borderColor} mb-1.5`}
                >
                  <Icon
                    className={`w-5.5 h-5.5 ${item.color} transition-transform duration-200 group-hover:scale-105`}
                    strokeWidth={2}
                  />
                </div>
                <span className="text-[12px] font-medium text-slate-700 leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
