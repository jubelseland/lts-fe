"use client";

import { MapPin } from "lucide-react";
import { useTranslation } from "@/store/i18n-store";
import {
  resolveStudentSessionCoach,
  resolveStudentSessionLocation,
  resolveStudentSessionTime,
  resolveStudentSessionTitle,
} from "@/lib/api/students/student-session.utils";

type StudentSession = Record<string, unknown>;

interface DashboardScheduleProps {
  sessions: StudentSession[];
  coachNamesById: ReadonlyMap<string, string>;
  onOpenSchedule: () => void;
}

export function DashboardSchedule({ sessions, coachNamesById, onOpenSchedule }: DashboardScheduleProps) {
  const { t } = useTranslation();

  return (
    <div className="px-5 mb-10">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-bold text-slate-800">
          {t("dash_today_schedule")}
        </h3>
        <button
          type="button"
          onClick={onOpenSchedule}
          className="text-xs font-semibold text-brand-600 hover:text-brand-700 transition-colors cursor-pointer"
        >
          {t("dash_see_all")}
        </button>
      </div>

      <div className="space-y-3">
        {sessions.length > 0 ? (
          sessions.map((session, index) => {
            const time = resolveStudentSessionTime(session);
            const coach = resolveStudentSessionCoach(session, coachNamesById);
            const location = resolveStudentSessionLocation(session);

            return (
              <button
                type="button"
                key={String(session.id || `session-${index}`)}
                onClick={onOpenSchedule}
                className="w-full bg-white border border-slate-100 p-4 rounded-2xl flex items-center gap-4 shadow-sm hover:border-brand-200 transition-colors cursor-pointer group text-left"
              >
                <div className="bg-brand-50 text-brand-700 w-14 flex flex-col items-center justify-center py-2.5 rounded-xl border border-brand-100 flex-shrink-0 group-hover:bg-brand-100 transition-colors">
                  <span className="text-sm font-bold leading-none">
                    {time.split(" - ")[0]}
                  </span>
                  <span className="text-[9px] font-semibold uppercase tracking-wide mt-1">
                    WIB
                  </span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-bold text-slate-800 truncate mb-1 group-hover:text-brand-700 transition-colors">
                    {resolveStudentSessionTitle(session)}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1.5 truncate">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-shrink-0" />
                      {coach === "-" ? "Pelatih belum ditentukan" : coach}
                    </span>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1.5 truncate">
                      <MapPin className="w-3 h-3 text-slate-300 flex-shrink-0" />
                      {location}
                    </span>
                  </div>
                </div>
              </button>
            );
          })
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-400">
            Belum ada jadwal latihan.
          </div>
        )}
      </div>
    </div>
  );
}
