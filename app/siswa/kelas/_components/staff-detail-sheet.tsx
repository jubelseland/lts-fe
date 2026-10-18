"use client";

import { CalendarRange, IdCard } from "lucide-react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { formatAssignmentPeriod } from "@/lib/api/teams/teams.catalog";
import type { TeamStaff } from "@/lib/api/teams/teams.schemas";
import { useTranslation } from "@/store/i18n-store";
import { CoachPhoto } from "./staff-card";

interface StaffDetailSheetProps {
  open: boolean;
  staff: TeamStaff | null;
  onClose: () => void;
}

export function StaffDetailSheet({ open, staff, onClose }: StaffDetailSheetProps) {
  const { t, lang } = useTranslation();
  const period = staff
    ? formatAssignmentPeriod(staff.startsAt, staff.endsAt, lang)
    : null;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      labelledBy="staff-detail-title"
      className="max-h-[86dvh]"
    >
      {staff ? (
        <div className="space-y-5 pb-[env(safe-area-inset-bottom)]">
          <div className="flex items-start gap-4 pr-8">
            <CoachPhoto name={staff.name} photoUrl={staff.photoUrl} size="lg" />
            <div className="min-w-0 pt-1">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
                {t("student_class_staff_detail")}
              </p>
              <h2 id="staff-detail-title" className="mt-1 text-lg font-bold text-slate-900">
                {staff.name}
              </h2>
              <p className="mt-1 text-sm font-medium text-slate-500">{staff.role}</p>
            </div>
          </div>

          <dl className="space-y-3">
            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-3.5 py-3">
              <IdCard className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
              <div className="min-w-0">
                <dt className="text-[11px] font-semibold text-slate-400">
                  {t("student_class_license")}
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-800">
                  {staff.licenseNumber || "—"}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50 px-3.5 py-3">
              <CalendarRange className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden="true" />
              <div className="min-w-0">
                <dt className="text-[11px] font-semibold text-slate-400">
                  {t("student_class_period")}
                </dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-800">
                  {period || t("student_class_period_unknown")}
                </dd>
              </div>
            </div>
          </dl>
        </div>
      ) : null}
    </BottomSheet>
  );
}
