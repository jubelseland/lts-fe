"use client";

import React, { useMemo } from "react";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Shield,
  UserRound,
  Users,
  Calendar,
} from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { TeamPlayerCard } from "@/components/cards/TeamPlayerCard";
import { useTranslation } from "@/store/i18n-store";
import {
  formatKelompokUsia,
  useCoachSquadDetail,
  useCoachSquadStudents,
  useCoachSquads,
  useCoachProfile,
  useCoachSessions,
} from "@/lib/api/coach/use-coach";
import {
  useEmployeeSquadDetail,
  useEmployeeSquadStudents,
  useEmployeeSquads,
  useEmployeeSessionFilters,
  useEmployeeSessions,
} from "@/lib/api/employee/use-employee";
import { useCoachSchedules } from "@/lib/api/schedules/use-schedules";
import { getApiStudents } from "@/lib/api/coach/coach-attendance.utils";
import type { TeamPlayer } from "@/lib/api/teams/teams.schemas";
import { useSectionBack } from "@/lib/nav/use-section-back";
import { usePwaUserStore } from "@/store/pwa-user-store";

function isUuid(val?: string | null): boolean {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) return true;
  if (/^[0-9a-f]{32}$/i.test(trimmed)) return true;
  if (/^[0-9A-HJKMNP-TV-Z]{26}$/i.test(trimmed)) return true;
  return false;
}

function extractPersonName(val: any): string | null {
  if (!val) return null;
  if (typeof val === "string") {
    const t = val.trim();
    if (t && t !== "null" && t !== "undefined" && !isUuid(t)) {
      return t;
    }
    return null;
  }
  if (typeof val === "object") {
    return (
      extractPersonName(val.full_name) ||
      extractPersonName(val.name) ||
      extractPersonName(val.coach_name) ||
      extractPersonName(val.nama) ||
      extractPersonName(val.nama_lengkap) ||
      extractPersonName(val.display_name) ||
      extractPersonName(val.user?.full_name) ||
      extractPersonName(val.user?.name) ||
      extractPersonName(val.profile?.full_name) ||
      extractPersonName(val.profile?.name) ||
      extractPersonName(val.coach_profile?.full_name) ||
      extractPersonName(val.coach_profile?.name) ||
      extractPersonName(val.employee?.full_name) ||
      extractPersonName(val.employee?.name) ||
      extractPersonName(val.coach?.name) ||
      extractPersonName(val.head_coach?.name) ||
      null
    );
  }
  return null;
}

export default function CoachClassRosterPage() {
  const params = useParams();
  const { goBack } = useSectionBack();
  const { t } = useTranslation();

  const user = usePwaUserStore((state) => state.user);
  const isEmployee =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  const rawId = typeof params?.id === "string" ? params.id : Array.isArray(params?.id) ? params.id[0] : "";

  // 1. Ambil daftar skuad umum & filter
  const { data: rawEmployeeSquads, isLoading: isEmpSquadsLoading } = useEmployeeSquads(undefined, { enabled: isEmployee });
  const { data: rawCoachSquads, isLoading: isCoachSquadsLoading } = useCoachSquads({ enabled: !isEmployee });
  const { data: rawEmpFilters } = useEmployeeSessionFilters(undefined, { enabled: isEmployee });
  const { data: coachProfile } = useCoachProfile({ enabled: !isEmployee });
  const { data: rawEmpSessions } = useEmployeeSessions(undefined, { enabled: isEmployee });
  const { data: rawCoachSessions } = useCoachSessions(undefined, { enabled: !isEmployee });
  const { data: rawSchedules } = useCoachSchedules(undefined, { enabled: !isEmployee });

  // Cari skuad dari list
  const matchingSquad = useMemo(() => {
    const pool = [
      ...(Array.isArray(rawEmployeeSquads) ? rawEmployeeSquads : []),
      ...(Array.isArray(rawEmployeeSquads?.data) ? rawEmployeeSquads.data : []),
      ...(Array.isArray(rawCoachSquads) ? rawCoachSquads : []),
      ...(Array.isArray(rawCoachSquads?.data) ? rawCoachSquads.data : []),
      ...(Array.isArray(rawEmpFilters?.squads) ? rawEmpFilters.squads : []),
    ];
    return (
      pool.find((s: any, idx: number) =>
        String(s.id) === String(rawId) ||
        String(s.squad_id) === String(rawId) ||
        String(idx + 1) === String(rawId)
      ) || null
    );
  }, [rawEmployeeSquads, rawCoachSquads, rawEmpFilters, rawId]);

  const realSquadId = matchingSquad?.id || matchingSquad?.squad_id || rawId;

  // 2. Ambil data detail Skuad dari API Coach atau Employee
  const { data: rawCoachSquadDetail, isLoading: isCoachDetailLoading } = useCoachSquadDetail(realSquadId, {
    enabled: Boolean(realSquadId),
  });
  const { data: rawEmpSquadDetail, isLoading: isEmpDetailLoading } = useEmployeeSquadDetail(realSquadId, {
    enabled: isEmployee && Boolean(realSquadId),
  });
  const squadDetail = (rawCoachSquadDetail && Object.keys(rawCoachSquadDetail).length > 0)
    ? rawCoachSquadDetail
    : (rawEmpSquadDetail || matchingSquad);

  // 3. Ambil data siswa/pemain skuad murni dari API
  const { data: rawCoachStudents, isLoading: isCoachStudentsLoading } = useCoachSquadStudents(realSquadId, {
    enabled: Boolean(realSquadId),
  });
  const { data: rawEmpStudents, isLoading: isEmpStudentsLoading } = useEmployeeSquadStudents(realSquadId, {
    enabled: isEmployee && Boolean(realSquadId),
  });
  const squadStudents =
    (Array.isArray(rawCoachStudents) && rawCoachStudents.length > 0)
      ? rawCoachStudents
      : (Array.isArray(rawEmpStudents) && rawEmpStudents.length > 0 ? rawEmpStudents : []);
  const isStudentsLoading = isCoachStudentsLoading || (isEmployee && isEmpStudentsLoading);

  // Map kelompok usia
  const ageClassMap = useMemo(() => {
    const map = new Map<string, string>();
    const rawAgeClasses =
      rawEmpFilters?.age_classes ||
      rawEmpFilters?.data?.age_classes ||
      rawEmpFilters?.ageClasses ||
      [];

    if (Array.isArray(rawAgeClasses)) {
      rawAgeClasses.forEach((ac: any) => {
        const id = String(ac.id || ac.age_class_id || "").trim();
        const name = ac.name || ac.title || ac.code || "";
        if (id && name) {
          map.set(id, name);
        }
      });
    }
    return map;
  }, [rawEmpFilters]);

  // Map ID pelatih ke nama pelatih
  const coachMap = useMemo(() => {
    const map = new Map<string, string>();

    const activeCoachProfile = coachProfile as any;
    if (activeCoachProfile?.id) {
      const pName = activeCoachProfile.full_name || activeCoachProfile.name;
      if (pName && !isUuid(pName)) map.set(String(activeCoachProfile.id), pName.trim());
    }
    if (activeCoachProfile?.coach_profile_id) {
      const pName = activeCoachProfile.full_name || activeCoachProfile.name;
      if (pName && !isUuid(pName)) map.set(String(activeCoachProfile.coach_profile_id), pName.trim());
    }

    const filterCoaches =
      rawEmpFilters?.coaches ||
      rawEmpFilters?.data?.coaches ||
      rawEmpFilters?.coach_profiles ||
      rawEmpFilters?.employees ||
      rawEmpFilters?.data?.employees;

    if (Array.isArray(filterCoaches)) {
      filterCoaches.forEach((c: any) => {
        const cName =
          c?.full_name ||
          c?.name ||
          c?.coach_name ||
          c?.employee?.full_name ||
          c?.employee?.name ||
          c?.user?.name;
        if (cName && typeof cName === "string" && !isUuid(cName)) {
          if (c.id) map.set(String(c.id), cName.trim());
          if (c.coach_profile_id) map.set(String(c.coach_profile_id), cName.trim());
          if (c.coach_id) map.set(String(c.coach_id), cName.trim());
        }
      });
    }

    return map;
  }, [coachProfile, rawEmpFilters]);

  // Format penamaan kelompok usia
  const squadMerged = squadDetail || matchingSquad;
  const rawAgeClassId = String(
    squadMerged?.age_class_id ||
    squadMerged?.ageClassId ||
    squadMerged?.age_class?.id ||
    ""
  ).trim();

  const mappedAgeName = rawAgeClassId ? ageClassMap.get(rawAgeClassId) : "";

  const rawKu =
    squadMerged?.age_class?.name ||
    squadMerged?.age_class?.title ||
    squadMerged?.ageClass?.name ||
    squadMerged?.ageClass?.title ||
    squadMerged?.age_class_name ||
    squadMerged?.ageClassName ||
    mappedAgeName ||
    (typeof squadMerged?.age_class === "string" && !squadMerged.age_class.startsWith("01")
      ? squadMerged.age_class
      : "") ||
    squadMerged?.age_group ||
    squadMerged?.ku ||
    "";

  const ageClassFormatted = rawKu ? formatKelompokUsia(rawKu) : "Kelompok Usia Akademi";
  const squadTitle = squadMerged?.name || squadMerged?.title || squadMerged?.squad_name || `Skuad #${rawId}`;

  // Ekstrak nama pelatih dari skuad murni API
  const headCoach = useMemo(() => {
    // 1. Direct coach
    const directCoach =
      extractPersonName(squadMerged?.head_coach) ||
      extractPersonName(squadMerged?.coach) ||
      extractPersonName(squadMerged?.coach_name) ||
      extractPersonName(squadMerged?.instructor) ||
      extractPersonName(squadMerged?.trainer) ||
      extractPersonName(squadMerged?.pelatih);

    if (directCoach && !isUuid(directCoach)) return directCoach;

    // 2. Coaches array
    if (Array.isArray(squadMerged?.coaches) && squadMerged.coaches.length > 0) {
      const c = extractPersonName(squadMerged.coaches[0]);
      if (c && !isUuid(c)) return c;
    }

    // 3. Staffs array
    if (Array.isArray(squadMerged?.staffs) && squadMerged.staffs.length > 0) {
      const s = extractPersonName(squadMerged.staffs[0]);
      if (s && !isUuid(s)) return s;
    }

    // 4. coachMap by ID
    const targetCoachId = squadMerged?.coach_profile_id ?? squadMerged?.coach_id ?? squadMerged?.employee_id;
    if (targetCoachId && coachMap.has(String(targetCoachId))) {
      const mapped = coachMap.get(String(targetCoachId));
      if (mapped && !isUuid(mapped)) return mapped;
    }

    // 5. From sessions
    const allSessions = [
      ...(Array.isArray(rawEmpSessions) ? rawEmpSessions : []),
      ...(Array.isArray(rawEmpSessions?.data) ? rawEmpSessions.data : []),
      ...(Array.isArray(rawCoachSessions) ? rawCoachSessions : []),
      ...(Array.isArray(rawCoachSessions?.data) ? rawCoachSessions.data : []),
      ...(Array.isArray(rawSchedules) ? rawSchedules : []),
      ...(Array.isArray(rawSchedules?.data) ? rawSchedules.data : []),
    ];

    const matchSess = allSessions.find(
      (s: any) => String(s.squad_id || s.squad?.id || s.batch_id) === String(realSquadId)
    );

    if (matchSess) {
      const sessCoach =
        extractPersonName(matchSess.coach) ||
        extractPersonName(matchSess.coach_profile) ||
        extractPersonName(matchSess.head_coach) ||
        extractPersonName(matchSess.coach_name);
      if (sessCoach && !isUuid(sessCoach)) return sessCoach;
    }

    return "Belum ditentukan";
  }, [squadMerged, coachMap, rawEmpSessions, rawCoachSessions, rawSchedules, realSquadId]);

  const schedule =
    squadMerged?.schedule ||
    squadMerged?.training_days ||
    squadMerged?.training_schedule ||
    "Sesuai Jadwal Latihan";

  // Data pemain murni dari response API (tanpa dummy)
  const players: TeamPlayer[] = useMemo(() => {
    const studentMap = new Map<string, TeamPlayer>();

    // Ambil dari seluruh sumber API terverifikasi
    const apiSources = [
      ...getApiStudents(squadStudents),
      ...getApiStudents(squadDetail),
      ...getApiStudents(matchingSquad),
      ...getApiStudents(matchingSquad?.students),
      ...getApiStudents(squadMerged?.students),
      ...getApiStudents(squadMerged?.players),
      ...getApiStudents(squadMerged?.members),
    ];

    apiSources.forEach((std, idx) => {
      if (std?.id && !studentMap.has(std.id)) {
        studentMap.set(std.id, {
          id: std.id,
          student_id: std.id,
          name: std.name,
          position: std.position || "-",
          number: std.jerseyNumber,
          is_captain: idx === 0,
          is_me: false,
          photo_url: null,
        });
      }
    });

    // Jika array squadStudents asli berisi data objek
    if (studentMap.size === 0 && Array.isArray(squadStudents) && squadStudents.length > 0) {
      squadStudents.forEach((item: any, idx: number) => {
        const studentObj = item.student || item.student_profile || item.user || item.player || item;
        const studentId = String(item.student_id || studentObj.id || item.id || `stu-${idx}`);
        const studentName =
          studentObj.full_name ||
          studentObj.name ||
          studentObj.nama ||
          studentObj.nama_lengkap ||
          item.name ||
          item.student_name ||
          `Pemain #${idx + 1}`;

        if (!studentMap.has(studentId)) {
          studentMap.set(studentId, {
            id: studentId,
            student_id: studentId,
            name: studentName,
            position: item.position || studentObj.position || "-",
            number: Number(item.jersey_number || studentObj.jersey_number || item.number || 0) || undefined,
            is_captain: Boolean(item.is_captain || studentObj.is_captain),
            is_me: false,
            photo_url: studentObj.photo_path || studentObj.photo_url || item.photo_path || null,
          });
        }
      });
    }

    return Array.from(studentMap.values());
  }, [squadStudents, squadDetail, matchingSquad, squadMerged]);

  return (
    <div className="flex flex-col w-full min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      {/* 1. STICKY HEADER DENGAN TOMBOL KEMBALI */}
      <div className="bg-white px-4 sm:px-5 pt-6 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 flex items-center">
        <div className="flex items-center space-x-3 min-w-0 flex-1">
          <button
            onClick={goBack}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all cursor-pointer shrink-0 shadow-2xs"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight truncate">
              Roster Pemain {ageClassFormatted}
            </h1>
            <p className="text-[11px] text-slate-500 font-medium truncate">
              Liga Top Skor • {squadTitle}
            </p>
          </div>
        </div>
      </div>

      {/* 2. BODY CONTENT */}
      <div className="p-4 sm:p-5 max-w-lg mx-auto w-full space-y-5">
        {/* HERO BANNER TIM */}
        <div className="rounded-3xl p-5 text-white bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-600 shadow-lg shadow-amber-500/20 relative overflow-hidden">
          <div className="absolute -right-8 -bottom-8 w-36 h-36 bg-white/10 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-center gap-4 relative z-10">
            <div className="w-13 h-13 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shrink-0 border border-white/30 shadow-inner">
              <Shield className="w-7 h-7 text-white drop-shadow-xs" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <h2 className="font-extrabold text-base sm:text-lg tracking-tight leading-tight truncate">
                  {squadTitle}
                </h2>
                <span className="text-[10px] font-black bg-white/25 px-2 py-0.5 rounded-full border border-white/30 shrink-0 uppercase">
                  {ageClassFormatted}
                </span>
              </div>

              <p className="text-[11px] text-amber-100 font-medium leading-snug flex items-center gap-1.5 truncate">
                <UserRound className="w-3.5 h-3.5 shrink-0 text-amber-200" />
                <span>Pelatih Kepala: <strong className="text-white">{headCoach}</strong></span>
              </p>

              <p className="text-[10px] text-amber-200/90 font-medium mt-1 flex items-center gap-1.5 truncate">
                <Calendar className="w-3 h-3 shrink-0" />
                <span>{schedule}</span>
              </p>
            </div>
          </div>
        </div>

        {/* 3. DAFTAR PEMAIN (MURNI DATA API) */}
        <div className="space-y-3">
          <div className="flex justify-between items-center px-1">
            <span className="text-xs font-black text-slate-800 tracking-tight">
              {t("student_team_player_list") || "Daftar Pemain"}
            </span>
            <span className="text-[11px] font-black text-slate-600 bg-slate-200/80 px-2.5 py-0.5 rounded-lg">
              {players.length} {t("student_team_player_count") || "Pemain"}
            </span>
          </div>

          {isStudentsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 bg-white rounded-2xl border border-slate-100 animate-pulse" />
              ))}
            </div>
          ) : players.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center border border-slate-100 text-slate-400 shadow-xs">
              <Users className="w-10 h-10 mx-auto mb-2 text-slate-300" />
              <p className="text-xs font-bold text-slate-700">Belum Ada Pemain Terdaftar</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Daftar pemain akan muncul di sini setelah siswa ditambahkan ke skuad ini di sistem.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5">
              {players.map((player) => (
                <TeamPlayerCard
                  key={player.id}
                  player={player}
                  isCurrent={false}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MOBILE DOCK */}
      <MobileDock />
    </div>
  );
}
