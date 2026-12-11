"use client";

import {
  BarChart3,
  ClipboardCheck,
  CreditCard,
  FileText,
  LayoutGrid,
  Lock,
  Presentation,
  ShoppingBag,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { pageAccess } from "@/lib/subscription/rules";
import { useSubscription } from "@/lib/subscription/use-subscription";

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
  const { subscription, viewer, canOpen } = useSubscription();
  // Menu di luar paket disembunyikan; saat SSB terkunci, sisanya tetap tampil tetapi mati.
  const planOnly = subscription && { ...subscription, locked: false };
  const items = getMenuItems(t).filter(
    (item) => pageAccess(item.path, planOnly, viewer) === "ok",
  );

  return (
    <div className="px-5 mb-8">
      <h3 className="text-base font-bold text-slate-800 mb-3.5">
        {t("dash_menu_title")}
      </h3>
      <div className="grid grid-cols-4 gap-y-6 gap-x-2 text-center">
        {items.map((item) => {
          const Icon = item.icon;
          const locked = !canOpen(item.path);
          return (
            <button
              type="button"
              key={item.path}
              disabled={locked}
              onClick={() => onNavigate(item.path)}
              aria-label={locked ? `${item.label}, ${t("sub_locked_badge")}` : undefined}
              className="flex flex-col items-center group cursor-pointer disabled:cursor-not-allowed"
            >
              <div
                className={`relative w-13 h-13 sm:w-14 sm:h-14 rounded-[20px] flex items-center justify-center border mb-1.5 transition-all duration-150 ${
                  locked
                    ? "bg-slate-100 border-slate-200"
                    : "bg-brand-50/90 border-brand-100 shadow-[0_2px_8px_rgba(43,57,144,0.07)] hover:bg-brand-100/80 active:scale-95"
                }`}
              >
                <Icon
                  className={`w-6 h-6 transition-transform duration-200 ${
                    locked ? "text-slate-300" : `${item.color} group-hover:scale-110`
                  }`}
                />
                {locked && (
                  <span className="absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full border-2 border-white bg-slate-400 text-white">
                    <Lock className="size-2.5" aria-hidden="true" />
                  </span>
                )}
              </div>
              <span
                className={`text-[12px] font-semibold leading-tight ${locked ? "text-slate-400" : "text-slate-700"}`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
