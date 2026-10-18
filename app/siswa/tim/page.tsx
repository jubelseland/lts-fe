"use client";

import React from "react";
import { ArrowLeft, Shield, UserRound, Users } from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { TeamPlayerCard } from "@/components/cards/TeamPlayerCard";
import { useTranslation } from "@/store/i18n-store";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useSquadStudents } from "@/lib/api/squads/use-squads";
import { useStudentTeam } from "@/lib/api/teams/use-teams";
import {
  getTeamCoachName,
  getTeamCoachRole,
  isCurrentTeamPlayer,
  sortRosterWithCurrentFirst,
  toTeamPlayerFromSquad,
} from "@/lib/api/teams/teams.catalog";
import { useSectionBack } from "@/lib/nav/use-section-back";

export default function TeamRosterPage() {
  const { goBack } = useSectionBack();
  const { t } = useTranslation();
  const user = usePwaUserStore((state) => state.user);
  const studentProfile = user?.profiles?.student;
  const currentUser = {
    id: user?.id || "siswa-local",
    name: studentProfile?.name || user?.name || "Imanda",
    studentId: studentProfile?.id ? String(studentProfile.id) : undefined,
  };
  const { data: team, isLoading: isTeamLoading, isError: isTeamError } = useStudentTeam(currentUser);
  const { data: squadStudents = [], isLoading: isSquadLoading } = useSquadStudents(Boolean(team));

  const rosterSource =
    squadStudents.length > 0
      ? squadStudents.map(toTeamPlayerFromSquad)
      : (team?.players ?? []);
  const players = sortRosterWithCurrentFirst(rosterSource, currentUser);
  const teamName = team?.name || t("student_team_fallback_name");
  const coachName = team ? getTeamCoachName(team) : null;
  const coachRole = team ? getTeamCoachRole(team) : null;
  const isLoading = isTeamLoading;

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-8">
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 flex items-center space-x-3.5">
        <button
          onClick={goBack}
          className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer shrink-0"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-lg font-bold text-slate-900 leading-tight">
          {t("student_team_title")}
        </h1>
      </div>

      <div className="p-5 max-w-lg mx-auto w-full space-y-6">
        {isLoading ? (
          <>
            <p className="sr-only">{t("student_team_loading")}</p>
            <div className="rounded-2xl h-22 bg-slate-200/70 animate-pulse" />
            <div className="space-y-3">
              <div className="h-4 w-28 bg-slate-200/80 rounded-md animate-pulse" />
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-18 bg-white rounded-2xl border border-slate-100 animate-pulse"
                />
              ))}
            </div>
          </>
        ) : isTeamError || !team ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-slate-100 text-slate-400 shadow-sm">
            <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-xs font-medium">{t("student_team_empty")}</p>
          </div>
        ) : (
          <>
            <div className="rounded-2xl p-4 flex gap-4 items-center text-white bg-linear-to-r from-amber-500 to-yellow-600 shadow-lg shadow-amber-500/20">
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center shrink-0">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm tracking-wide truncate">{teamName}</h3>
                  {team.age_class && (
                    <span className="text-[10px] font-bold bg-white/20 px-1.5 py-0.5 rounded-md shrink-0">
                      {team.age_class}
                    </span>
                  )}
                </div>
                {coachName ? (
                  <p className="text-[11px] text-white/90 leading-snug mt-1 flex items-center gap-1.5 min-w-0">
                    <UserRound className="w-3.5 h-3.5 shrink-0 text-white/80" />
                    <span className="truncate">
                      <span className="text-white/75">{coachRole || t("student_team_coach")}</span>
                      <span className="text-white/60"> · </span>
                      <span className="font-semibold">{coachName}</span>
                    </span>
                  </p>
                ) : (
                  <p className="text-[11px] text-white/90 leading-snug mt-0.5 pr-2">
                    {team.description || t("student_team_desc")}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center px-1 mb-1">
                <span className="text-xs font-bold text-slate-800">
                  {t("student_team_player_list")}
                </span>
                <span className="text-[11px] font-bold text-slate-400 bg-slate-200 px-2 py-0.5 rounded-md">
                  {isSquadLoading ? "…" : `${players.length} ${t("student_team_player_count")}`}
                </span>
              </div>

              {isSquadLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-18 bg-white rounded-2xl border border-slate-100 animate-pulse"
                    />
                  ))}
                </div>
              ) : players.length === 0 ? (
                <div className="bg-white rounded-2xl p-7 text-center border border-slate-100 text-slate-400 shadow-sm">
                  <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                  <p className="text-xs font-medium">{t("student_team_empty")}</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {players.map((player) => (
                    <TeamPlayerCard
                      key={player.id}
                      player={player}
                      isCurrent={isCurrentTeamPlayer(player, currentUser)}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <MobileDock />
    </div>
  );
}
