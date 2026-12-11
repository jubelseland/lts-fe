"use client";

import React, { useMemo } from "react";
import { ArrowLeft, CalendarX2, Clock, LogIn, LogOut, MapPin } from "lucide-react";
import { useSectionBack } from "@/lib/nav/use-section-back";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useCoachAttendanceHistory } from "@/lib/api/coach/use-coach";
import { useEmployeeAttendanceHistory } from "@/lib/api/employee/use-employee";
import {
  buildHistoryEntries,
  formatEntryTime,
  groupEntriesByMonth,
  type AttendanceHistoryEntry,
} from "./_utils/history-entries";

const STATUS_STYLE: Record<AttendanceHistoryEntry["status"], string> = {
  present: "bg-emerald-50 text-emerald-700 border-emerald-200",
  late: "bg-amber-50 text-amber-700 border-amber-200",
  absent: "bg-rose-50 text-rose-700 border-rose-200",
  unknown: "bg-slate-100 text-slate-600 border-slate-200",
};

const STATUS_LABEL: Record<AttendanceHistoryEntry["status"], string> = {
  present: "Hadir",
  late: "Telat",
  absent: "Alpa",
  unknown: "Tercatat",
};

function TimeCell({
  icon: Icon,
  label,
  value,
  distance,
}: {
  icon: typeof LogIn;
  label: string;
  value: string | null;
  distance: number | null;
}) {
  return (
    <div className="min-w-0 flex-1 rounded-2xl border border-slate-100 bg-slate-50/70 px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400">
        <Icon className="size-3.5" aria-hidden="true" />
        <span>{label}</span>
      </div>
      <p className="mt-1 text-base font-bold tabular-nums text-slate-900">
        {value ?? "--:--"}
      </p>
      {distance !== null ? (
        <p className="mt-0.5 flex items-center gap-1 text-[10px] font-medium text-slate-400">
          <MapPin className="size-3" aria-hidden="true" />
          {Math.round(distance)} m dari lokasi
        </p>
      ) : null}
    </div>
  );
}

export default function RiwayatAbsensiPelatihPage() {
  const { goBack } = useSectionBack();
  const user = usePwaUserStore((state) => state.user);
  const isEmployee =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  const coachQuery = useCoachAttendanceHistory({ enabled: !isEmployee });
  const employeeQuery = useEmployeeAttendanceHistory(undefined, { enabled: isEmployee });

  const raw = isEmployee ? employeeQuery.data : coachQuery.data;
  const isLoading = isEmployee ? employeeQuery.isLoading : coachQuery.isLoading;

  const groups = useMemo(() => groupEntriesByMonth(buildHistoryEntries(raw)), [raw]);

  return (
    <div className="flex min-h-screen w-full flex-col bg-slate-50 pb-10 font-sans text-slate-800">
      <div className="sticky top-0 z-30 flex items-center space-x-3.5 border-b border-slate-100 bg-white px-5 pt-[calc(var(--safe-top)+1.25rem)] pb-4 shadow-xs">
        <button
          type="button"
          onClick={goBack}
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-700 transition-all hover:bg-slate-200 active:scale-95"
          aria-label="Kembali"
        >
          <ArrowLeft className="size-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-lg leading-tight font-bold text-slate-900">Riwayat Absensi</h1>
          <p className="text-[11px] font-medium text-slate-400">
            Jam check-in dan check-out
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md space-y-6 p-5">
        {isLoading ? (
          <div className="space-y-3" role="status" aria-live="polite">
            {[0, 1, 2].map((key) => (
              <div key={key} className="h-36 animate-pulse rounded-3xl bg-slate-200/70" />
            ))}
            <span className="sr-only">Memuat riwayat absensi</span>
          </div>
        ) : groups.length === 0 ? (
          <div className="flex flex-col items-center rounded-3xl border border-slate-100 bg-white px-6 py-12 text-center">
            <CalendarX2 className="mb-3 size-10 text-slate-300" aria-hidden="true" />
            <p className="text-sm font-bold text-slate-700">Belum ada riwayat absensi</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Riwayat muncul setelah Anda melakukan check-in pada sesi latihan.
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <section key={group.key} className="space-y-2.5">
              <h2 className="px-1 text-xs font-semibold tracking-wider text-slate-400 uppercase">
                {group.label}
              </h2>
              {group.entries.map((entry) => (
                <article
                  key={entry.id}
                  className="space-y-3 rounded-3xl border border-slate-100 bg-white p-4 shadow-[0_2px_12px_rgba(0,0,0,0.02)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">{entry.dateLabel}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs font-medium text-slate-500">
                        <Clock className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        <span className="truncate">{entry.title}</span>
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLE[entry.status]}`}
                    >
                      {STATUS_LABEL[entry.status]}
                    </span>
                  </div>

                  <div className="flex gap-2.5">
                    <TimeCell
                      icon={LogIn}
                      label="Check-in"
                      value={formatEntryTime(entry.checkInAt)}
                      distance={entry.checkInDistance}
                    />
                    <TimeCell
                      icon={LogOut}
                      label="Check-out"
                      value={formatEntryTime(entry.checkOutAt)}
                      distance={entry.checkOutDistance}
                    />
                  </div>

                  {entry.notes ? (
                    <p className="rounded-2xl bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-500">
                      {entry.notes}
                    </p>
                  ) : null}
                </article>
              ))}
            </section>
          ))
        )}
      </div>
    </div>
  );
}
