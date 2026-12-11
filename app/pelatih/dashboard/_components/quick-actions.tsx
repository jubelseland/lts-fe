"use client";

import { AlertTriangle, BookOpen, ClipboardCheck, FileText } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import { useSubscription } from "@/lib/subscription/use-subscription";

type QuickActionsProps = {
  pendingLeavesCount?: number;
  pendingInjuriesCount?: number;
  onOpenAttendance: () => void;
  onOpenLeaves: () => void;
  onOpenMaterials: () => void;
  onOpenInjuries: () => void;
};

export function QuickActions({
  pendingLeavesCount = 0,
  pendingInjuriesCount = 0,
  onOpenAttendance,
  onOpenLeaves,
  onOpenMaterials,
  onOpenInjuries,
}: QuickActionsProps) {
  const { t } = useTranslation();
  const { canOpen } = useSubscription();
  const actions = [
    {
      path: "/pelatih/absensi",
      label: t("coach_dash_attendance"),
      icon: ClipboardCheck,
      className: "bg-brand-50 text-brand-600 group-hover:bg-brand-100",
      onClick: onOpenAttendance,
    },
    {
      path: "/pelatih/izin",
      label: t("coach_dash_permit"),
      icon: FileText,
      className: "bg-brandred-50 text-brandred-600 group-hover:bg-brandred-100",
      onClick: onOpenLeaves,
      badge: pendingLeavesCount,
    },
    {
      path: "/pelatih/materi",
      label: t("coach_dash_material"),
      icon: BookOpen,
      className: "bg-brand-50 text-brand-600 group-hover:bg-brand-100",
      onClick: onOpenMaterials,
    },
    {
      path: "/pelatih/cidera",
      label: t("coach_dash_injury"),
      icon: AlertTriangle,
      className: "bg-rose-50 text-rose-500 group-hover:bg-rose-100",
      onClick: onOpenInjuries,
      badge: pendingInjuriesCount,
    },
  ].filter((action) => canOpen(action.path));

  if (actions.length === 0) return null;

  return (
    <section className="bg-white rounded-[24px] p-5 shadow-sm border border-slate-100">
      <h2 className="text-[13px] font-bold text-slate-800 mb-4">{t("coach_dash_quick")}</h2>
      <div className="grid grid-cols-4 gap-2">
        {actions.map(({ label, icon: Icon, className, onClick, badge }) => (
          <button
            key={label}
            type="button"
            className="flex flex-col items-center group cursor-pointer"
            onClick={onClick}
          >
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-2 transition-colors relative ${className}`}>
              <Icon className="w-5 h-5" />
              {badge ? (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-amber-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center border-2 border-white shadow-xs">
                  {badge > 9 ? "9+" : badge}
                </span>
              ) : null}
            </div>
            <span className="text-[10px] font-medium text-slate-600 text-center leading-tight max-w-[60px]">
              {label}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
