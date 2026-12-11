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
        <h3 className="text-base font-bold text-[#27272A]">
          {t("dash_today_schedule")}
        </h3>
        <button
          type="button"
          onClick={onOpenSchedule}
          className="text-xs font-semibold text-[#C8102E] hover:text-[#A30D26] transition-colors cursor-pointer"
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
                className="w-full bg-white border border-[#E4E4E7] p-3.5 sm:p-4 rounded-[20px] flex items-center gap-3.5 sm:gap-4 shadow-[0_4px_16px_rgba(24,24,27,0.04)] hover:border-[#F8D2D7] transition-colors cursor-pointer group text-left"
              >
                <div className="bg-[#FCE7EA] text-[#C8102E] w-13 sm:w-14 flex flex-col items-center justify-center py-2 sm:py-2.5 rounded-xl border border-[#F8D2D7] flex-shrink-0 group-hover:bg-[#FAD6DC] transition-colors">
                  <span className="text-sm font-bold leading-none text-[#C8102E]">
                    {time.split(" - ")[0]}
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-[#A30D26] mt-1">
                    WIB
                  </span>
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-sm font-bold text-[#27272A] truncate mb-1 group-hover:text-[#C8102E] transition-colors">
                    {resolveStudentSessionTitle(session)}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[11px] text-[#71717A] font-medium flex items-center gap-1.5 truncate">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] flex-shrink-0" />
                      {coach === "-" ? "Pelatih belum ditentukan" : coach}
                    </span>
                    <span className="text-[10px] text-[#71717A] flex items-center gap-1.5 truncate">
                      <MapPin className="w-3 h-3 text-[#A1A1AA] flex-shrink-0" />
                      {location}
                    </span>
                  </div>
                </div>
              </button>
            );
          })
        ) : (
          <div className="rounded-[20px] border border-dashed border-[#E4E4E7] bg-white px-4 py-6 text-center text-xs text-[#71717A] shadow-[0_4px_16px_rgba(24,24,27,0.04)]">
            Belum ada jadwal latihan.
          </div>
        )}
      </div>
    </div>
  );
}
