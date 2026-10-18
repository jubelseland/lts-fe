"use client";

import React from "react";
import { CalendarDays, X } from "lucide-react";
import type { TrainingSession } from "../_utils/types";
import { CoachSessionCard } from "./coach-session-card";

interface SessionsListProps {
  isLoading: boolean;
  filteredSessions: TrainingSession[];
  selectedDay: string | null;
  onClearSelectedDay: () => void;
  isAdmin: boolean;
  onReschedule: (session: TrainingSession) => void;
  onCancel: (session: TrainingSession) => void;
  onOpenMateri: (session: TrainingSession) => void;
  onOpenSession: (session: TrainingSession) => void;
  onCompleteSession: (session: TrainingSession) => void;
  onViewAttendance: (session: TrainingSession) => void;
  onShowQr: (session: TrainingSession) => void;
}

export function SessionsList({
  isLoading,
  filteredSessions,
  selectedDay,
  onClearSelectedDay,
  isAdmin,
  onReschedule,
  onCancel,
  onOpenMateri,
  onOpenSession,
  onCompleteSession,
  onViewAttendance,
  onShowQr,
}: SessionsListProps) {
  return (
    <div className="p-5 max-w-lg mx-auto w-full space-y-4">
      {isLoading ? (
        <div className="bg-white border border-slate-100 rounded-3xl p-8 text-center space-y-3 shadow-xs animate-pulse">
          <div className="w-12 h-12 bg-slate-100 rounded-full mx-auto" />
          <div className="h-4 w-32 bg-slate-200 rounded mx-auto" />
          <div className="h-3 w-48 bg-slate-100 rounded mx-auto" />
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="bg-white border border-slate-200/80 rounded-3xl p-8 text-center space-y-3 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-100">
            <CalendarDays className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800">Tidak Ada Jadwal Latihan</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
              Tidak ada agenda latihan yang ditemukan pada filter kalender yang sedang aktif.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-2 px-1 pb-1">
            <div className="flex items-center space-x-2 min-w-0">
              <h3 className="font-bold text-slate-800 text-xs sm:text-sm truncate">
                Agenda Sesi Lapangan
              </h3>
              <span className="bg-slate-100 text-slate-600 text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded-full flex-shrink-0">
                {filteredSessions.length} Sesi
              </span>
            </div>

            {selectedDay ? (
              <button
                type="button"
                onClick={onClearSelectedDay}
                className="inline-flex items-center space-x-1 bg-sky-50 hover:bg-sky-100 text-sky-700 text-[11px] font-semibold px-2.5 py-1 rounded-full border border-sky-200/70 transition-colors cursor-pointer flex-shrink-0"
                title="Reset filter dan tampilkan semua jadwal"
              >
                <span>Filter: {typeof selectedDay === "string" ? selectedDay : ""}</span>
                <X className="w-3 h-3 text-sky-500 ml-1" />
              </button>
            ) : (
              <span className="text-[11px] text-slate-400 font-medium flex-shrink-0">
                Semua Jadwal
              </span>
            )}
          </div>

          {filteredSessions.map((session) => (
            <CoachSessionCard
              key={session.id}
              item={session}
              isSelected={selectedDay === session.sessionDate}
              isAdmin={isAdmin}
              onReschedule={onReschedule}
              onCancel={onCancel}
              onOpenMateri={onOpenMateri}
              onOpenSession={onOpenSession}
              onCompleteSession={onCompleteSession}
              onViewAttendance={onViewAttendance}
              onShowQr={onShowQr}
            />
          ))}
        </>
      )}
    </div>
  );
}
