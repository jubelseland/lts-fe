"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Users,
  ClipboardCheck,
  BookOpen,
  FolderX,
  BarChart3,
} from "lucide-react";
import { toast } from "sonner";
import { KelasCard, ClassGroup, CoachStaff } from "@/components/cards/KelasCard";
import { useTranslation } from "@/store/i18n-store";
import { useCoachSquads, useStaffOrCoachProfile, useCoachSessions, useCoachProfile } from "@/lib/api/coach/use-coach";
import { useCoachSchedules } from "@/lib/api/schedules/use-schedules";
import { useEmployeeSquads, useEmployeeSessionFilters, useEmployeeSessions } from "@/lib/api/employee/use-employee";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useSubscription } from "@/lib/subscription/use-subscription";

export function isUuid(val?: string | null): boolean {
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

export default function TeacherClassesPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { canOpen } = useSubscription();

  const user = usePwaUserStore((state) => state.user);
  const isEmployee =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  // 1. Ambil data skuad, filter, profil, dan sesi dari API
  const { data: rawEmployeeSquads, isLoading: isLoadingEmpSquads } = useEmployeeSquads(undefined, { enabled: isEmployee });
  const { data: rawEmpFilters, isLoading: isLoadingFilters } = useEmployeeSessionFilters(undefined, { enabled: isEmployee });
  const { data: rawCoachSquads, isLoading: isLoadingCoach } = useCoachSquads({ enabled: !isEmployee });
  const { data: coachProfile } = useCoachProfile({ enabled: !isEmployee });
  const { data: rawEmpSessions } = useEmployeeSessions(undefined, { enabled: isEmployee });
  const { data: rawCoachSessions } = useCoachSessions(undefined, { enabled: !isEmployee });
  const { data: rawSchedules } = useCoachSchedules(undefined, { enabled: !isEmployee });

  const isLoading = isEmployee ? (isLoadingEmpSquads || isLoadingFilters) : isLoadingCoach;

  // Map kelompok usia (Age Class) dari API filter / metadata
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

  // Unifikasi daftar Skuad murni dari response API
  const squadsList = useMemo(() => {
    const collectFrom = (source: any): any[] => {
      if (!source) return [];
      if (Array.isArray(source)) return source;
      if (Array.isArray(source.data)) return source.data;
      if (Array.isArray(source.squads)) return source.squads;
      if (Array.isArray(source.items)) return source.items;
      if (Array.isArray(source.data?.data)) return source.data.data;
      if (Array.isArray(source.data?.squads)) return source.data.squads;
      if (Array.isArray(source.data?.items)) return source.data.items;
      return [];
    };

    // Prioritas 1: API Endpoint Skuad Employee (GET /api/v1/pwa/employee/squads)
    const empSquads = collectFrom(rawEmployeeSquads);
    if (empSquads.length > 0) return empSquads;

    // Prioritas 2: Skuad dari API Filter Sesi Employee (GET /api/v1/pwa/employee/sessions/filters)
    const filterSquads = collectFrom(
      rawEmpFilters?.squads || rawEmpFilters?.data?.squads || rawEmpFilters
    );
    if (filterSquads.length > 0) return filterSquads;

    // Prioritas 3: Skuad Pelatih (GET /api/v1/pwa/coach/squads)
    const coachSquads = collectFrom(rawCoachSquads);
    if (coachSquads.length > 0) return coachSquads;

    return [];
  }, [rawEmployeeSquads, rawEmpFilters, rawCoachSquads]);

  // Map ID pelatih (coach_profile_id / coach_id / user_id) ke nama pelatih yang valid (Persis seperti jadwal latihan)
  const coachMap = useMemo(() => {
    const map = new Map<string, string>();

    // 1. Dari data profil coach pelatih
    const activeCoachProfile = coachProfile as any;
    if (activeCoachProfile?.id) {
      const pName = activeCoachProfile.full_name || activeCoachProfile.name;
      if (pName && !isUuid(pName)) {
        map.set(String(activeCoachProfile.id), pName.trim());
      }
    }
    if (activeCoachProfile?.coach_profile_id) {
      const pName = activeCoachProfile.full_name || activeCoachProfile.name;
      if (pName && !isUuid(pName)) {
        map.set(String(activeCoachProfile.coach_profile_id), pName.trim());
      }
    }

    // 2. Dari rawEmpFilters (coaches / coach_profiles / employees)
    const filterCoaches =
      rawEmpFilters?.coaches ||
      rawEmpFilters?.data?.coaches ||
      rawEmpFilters?.coach_profiles ||
      rawEmpFilters?.data?.coach_profiles ||
      rawEmpFilters?.coaches_list ||
      rawEmpFilters?.data?.coaches_list ||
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
          if (c.user_id) map.set(String(c.user_id), cName.trim());
        }
      });
    }

    // 3. Dari squadsList (skuad yang memiliki pelatih)
    squadsList.forEach((sq: any) => {
      const sqCoachName =
        extractPersonName(sq?.head_coach) ||
        extractPersonName(sq?.coach) ||
        extractPersonName(sq?.coach_name) ||
        extractPersonName(sq?.coach_profile);
      if (sqCoachName && !isUuid(sqCoachName)) {
        if (sq.coach_profile_id) map.set(String(sq.coach_profile_id), sqCoachName.trim());
        if (sq.coach_id) map.set(String(sq.coach_id), sqCoachName.trim());
        if (sq.head_coach_id) map.set(String(sq.head_coach_id), sqCoachName.trim());
        if (sq.employee_id) map.set(String(sq.employee_id), sqCoachName.trim());
      }
    });

    return map;
  }, [coachProfile, rawEmpFilters, squadsList]);

  // Mapping pelatih dari jadwal sesi latihan live (GET /sessions /schedules)
  const sessionSquadCoachMap = useMemo(() => {
    const map = new Map<string, CoachStaff[]>();
    const allSessions = [
      ...(Array.isArray(rawEmpSessions) ? rawEmpSessions : []),
      ...(Array.isArray(rawEmpSessions?.data) ? rawEmpSessions.data : []),
      ...(Array.isArray(rawCoachSessions) ? rawCoachSessions : []),
      ...(Array.isArray(rawCoachSessions?.data) ? rawCoachSessions.data : []),
      ...(Array.isArray(rawSchedules) ? rawSchedules : []),
      ...(Array.isArray(rawSchedules?.data) ? rawSchedules.data : []),
      ...(Array.isArray(rawSchedules?.sessions) ? rawSchedules.sessions : []),
    ];

    allSessions.forEach((sess: any) => {
      const sqId = String(
        sess.squad_id || sess.squad?.id || sess.squadId || sess.batch_id || sess.batch?.id || ""
      ).trim();
      if (!sqId) return;

      const targetCoachId = sess.coach_profile_id ?? sess.coach_id ?? sess.employee_id;
      const mappedFromId = targetCoachId ? coachMap.get(String(targetCoachId)) : null;

      const coachName =
        extractPersonName(sess.coach) ||
        extractPersonName(sess.coach_profile) ||
        extractPersonName(sess.head_coach) ||
        extractPersonName(sess.trainer) ||
        extractPersonName(sess.instructor) ||
        extractPersonName(sess.pelatih) ||
        extractPersonName(sess.coach_name) ||
        extractPersonName(sess.coach_full_name) ||
        extractPersonName(sess.nama_pelatih) ||
        extractPersonName(sess.employee) ||
        extractPersonName(sess.squad?.head_coach) ||
        extractPersonName(sess.squad?.coach) ||
        mappedFromId;

      if (coachName && !isUuid(coachName)) {
        const current = map.get(sqId) || [];
        if (!current.some((c) => c.name.toLowerCase() === coachName.toLowerCase())) {
          current.push({
            role: "Pelatih",
            name: coachName,
            icon: "coach",
          });
          map.set(sqId, current);
        }
      }
    });

    return map;
  }, [rawEmpSessions, rawCoachSessions, rawSchedules, coachMap]);

  // Transformasi data API Skuad menjadi ClassGroup
  const classesData: ClassGroup[] = useMemo(() => {
    if (!Array.isArray(squadsList) || squadsList.length === 0) {
      return [];
    }

    return squadsList.map((squad: any, idx: number) => {
      const squadIdStr = String(squad.id || squad.squad_id || idx + 1);

      // 1. Ekstrak nama skuad
      const squadName =
        squad.name ||
        squad.title ||
        squad.squad_name ||
        squad.squadName ||
        squad.batch?.name ||
        `Skuad #${idx + 1}`;

      // 2. Ekstrak ID & nama kelompok usia
      const rawAgeClassId = String(
        squad.age_class_id || squad.ageClassId || squad.age_class?.id || ""
      ).trim();
      const matchedAgeClassName = rawAgeClassId ? ageClassMap.get(rawAgeClassId) : "";

      const ageName =
        squad.age_class?.name ||
        squad.age_class?.title ||
        squad.ageClass?.name ||
        squad.ageClass?.title ||
        squad.age_class_name ||
        squad.ageClassName ||
        matchedAgeClassName ||
        (typeof squad.age_class === "string" && !squad.age_class.startsWith("01")
          ? squad.age_class
          : "") ||
        squad.age_group ||
        squad.ku ||
        "";

      // 3. Format judul kelas (misal: "U-12 - Tim Utama")
      let title = squadName;
      if (ageName && !squadName.toLowerCase().includes(ageName.toLowerCase())) {
        title = `${ageName} - ${squadName}`;
      }

      // 4. Hitung jumlah siswa aktif
      const totalStudents = Number(
        squad.students_count ??
        squad.total_students ??
        (Array.isArray(squad.students) ? squad.students.length : 0)
      );

      // 5. Ekstrak pelatih sesuai logika Jadwal Latihan
      const staffs: CoachStaff[] = [];

      // A. Cek coach / head_coach langsung pada skuad (persis sq?.coach?.full_name || sq?.coach?.name || sq?.coach_name || sq?.head_coach)
      const directSquadCoach =
        extractPersonName(squad?.coach) ||
        extractPersonName(squad?.head_coach) ||
        extractPersonName(squad?.coach_name) ||
        extractPersonName(squad?.instructor) ||
        extractPersonName(squad?.trainer) ||
        extractPersonName(squad?.pelatih);

      // B. Cek array coaches di skuad
      if (Array.isArray(squad.coaches) && squad.coaches.length > 0) {
        squad.coaches.forEach((c: any) => {
          const name = extractPersonName(c) || (c.id && coachMap.get(String(c.id)));
          if (name && !isUuid(name)) {
            staffs.push({
              role: c.pivot?.role || c.role || "Pelatih",
              name,
              icon: "coach",
            });
          }
        });
      }

      // C. Cek array staffs di skuad
      if (Array.isArray(squad.staffs) && squad.staffs.length > 0) {
        squad.staffs.forEach((s: any) => {
          const name = extractPersonName(s) || (s.id && coachMap.get(String(s.id)));
          if (name && !isUuid(name)) {
            staffs.push({
              role: s.role || "Staf Pelatih",
              name,
              icon: "coach",
            });
          }
        });
      }

      // D. Tambahkan directSquadCoach jika ada dan belum terdaftar
      if (
        directSquadCoach &&
        !isUuid(directSquadCoach) &&
        !staffs.some((s) => s.name.toLowerCase() === directSquadCoach.toLowerCase())
      ) {
        staffs.push({
          role: "Pelatih Kepala",
          name: directSquadCoach,
          icon: "coach",
        });
      }

      // E. Cek asisten pelatih pada skuad
      const asstCoach =
        extractPersonName(squad?.assistant_coach) ||
        extractPersonName(squad?.asisten_pelatih) ||
        extractPersonName(squad?.assistant_coach_name) ||
        extractPersonName(squad?.asisten_name);

      if (
        asstCoach &&
        !isUuid(asstCoach) &&
        !staffs.some((s) => s.name.toLowerCase() === asstCoach.toLowerCase())
      ) {
        staffs.push({
          role: "Asisten Pelatih",
          name: asstCoach,
          icon: "official",
        });
      }

      // F. Resolusi ID pelatih skuad via coachMap
      const targetCoachId = squad.coach_profile_id ?? squad.coach_id ?? squad.head_coach_id ?? squad.employee_id;
      if (targetCoachId && coachMap.has(String(targetCoachId))) {
        const mappedName = coachMap.get(String(targetCoachId));
        if (
          mappedName &&
          !isUuid(mappedName) &&
          !staffs.some((s) => s.name.toLowerCase() === mappedName.toLowerCase())
        ) {
          staffs.push({
            role: "Pelatih",
            name: mappedName,
            icon: "coach",
          });
        }
      }

      // G. Resolusi pelatih dari sesi latihan yang memiliki squad_id sama
      if (squadIdStr && sessionSquadCoachMap.has(squadIdStr)) {
        const sessionCoaches = sessionSquadCoachMap.get(squadIdStr) || [];
        sessionCoaches.forEach((sc) => {
          if (!staffs.some((s) => s.name.toLowerCase() === sc.name.toLowerCase())) {
            staffs.push(sc);
          }
        });
      }

      // H. Fallback: jika tidak ada data pelatih sama sekali dari API untuk skuad ini
      if (staffs.length === 0) {
        staffs.push({
          role: "Pelatih",
          name: "Belum ditentukan",
          icon: "coach",
        });
      }

      return {
        id: squadIdStr,
        title,
        ageRange:
          squad.description ||
          (ageName ? `Kelompok Usia ${ageName}` : "Pembinaan Liga Top Skor"),
        totalStudents,
        schedule: squad.schedule || squad.training_days || "Sesuai Jadwal Latihan",
        staffs,
      };
    });
  }, [squadsList, ageClassMap, coachMap, sessionSquadCoachMap]);

  // Akordion aktif: default tertutup saat pertama kali membuka halaman
  const [openClassId, setOpenClassId] = useState<string | null>(null);

  const handleToggle = (id: string) => {
    setOpenClassId((prev) => (prev === id ? null : id));
  };

  const renderCoachActions = (clsId: string) => (
    <div className="grid grid-cols-2 gap-2 mt-3 animate-in fade-in">
      <button 
        onClick={() => router.push(`/pelatih/kelas/${clsId}/roster`)}
        className="bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl text-[11px] font-bold transition-colors flex items-center justify-center space-x-1.5 border border-slate-200 cursor-pointer active:scale-95"
      >
        <Users className="w-3.5 h-3.5" />
        <span>{t("coach_class_roster") || "Susunan Pemain"}</span>
      </button>
      {canOpen("/pelatih/absensi") && (
      <button 
        onClick={() => router.push(`/pelatih/absensi?kelas=${clsId}`)}
        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 py-2.5 rounded-xl text-[11px] font-bold transition-colors flex items-center justify-center space-x-1.5 border border-emerald-200 cursor-pointer active:scale-95"
      >
        <ClipboardCheck className="w-3.5 h-3.5" />
        <span>{t("coach_class_attendance") || "Presensi"}</span>
      </button>
      )}
      {canOpen("/pelatih/materi") && (
      <button 
        onClick={() => router.push(`/pelatih/materi?kelas=${clsId}`)}
        className="bg-blue-50 hover:bg-blue-100 text-blue-700 py-2.5 rounded-xl text-[11px] font-bold transition-colors flex items-center justify-center space-x-1.5 border border-blue-200 cursor-pointer active:scale-95"
      >
        <BookOpen className="w-3.5 h-3.5" />
        <span>{t("coach_class_formation") || "Materi & Taktik"}</span>
      </button>
      )}
      {canOpen("/pelatih/cidera") && (
      <button 
        onClick={() => router.push("/pelatih/cidera")}
        className="bg-rose-50 hover:bg-rose-100 text-rose-700 py-2.5 rounded-xl text-[11px] font-bold transition-colors flex items-center justify-center space-x-1.5 border border-rose-200 cursor-pointer active:scale-95"
      >
        <ClipboardCheck className="w-3.5 h-3.5" />
        <span>{t("coach_class_injury_report") || "Laporan Medis"}</span>
      </button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-8 select-none font-sans">
      
      {/* TOP STICKY HEADER */}
      <div className="bg-white px-5 pt-7 pb-4 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
        <div className="flex items-center space-x-3.5">
          <button
            onClick={() => router.push("/pelatih/dashboard")}
            className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-slate-900">
              {t("coach_class_management") || "Manajemen Kelas & Skuad"}
            </h1>
          </div>
        </div>
      </div>

      {/* WRAPPER KONTEN */}
      <div className="p-5 max-w-lg mx-auto w-full space-y-4">
        
        {/* BANNER SINGKAT PENGENALAN AKADEMI */}
        <div className="bg-white border border-slate-100 p-4 rounded-2xl flex items-start space-x-3 shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 font-bold text-lg border border-blue-100">
            <BarChart3 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="text-xs leading-relaxed text-slate-600">
            <span className="font-bold block text-sm text-slate-800">
              {t("coach_class_active_list") || "Daftar Kelas Aktif"}
            </span>
            <p className="mt-0.5 font-medium">
              {t("coach_class_desc") || "Akses cepat untuk melihat susunan pemain (roster), melakukan absensi rutin, dan input evaluasi / nilai pemain di setiap kelas."}
            </p>
          </div>
        </div>

        {/* DAFTAR AKORDION KELAS (MURNI DATA DARI API EMPLOYEE / COACH) */}
        <div className="space-y-3 pt-2">
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-white rounded-[20px] p-5 border border-slate-100 shadow-2xs animate-pulse space-y-3"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-11 h-11 rounded-2xl bg-slate-100" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 bg-slate-100 rounded w-1/3" />
                      <div className="h-3 bg-slate-100 rounded w-1/2" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : classesData.length === 0 ? (
            <div className="bg-white border border-slate-100 rounded-[20px] p-8 text-center shadow-xs flex flex-col items-center">
              <div className="w-14 h-14 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-center text-slate-400 mb-3">
                <FolderX className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-bold text-slate-800 mb-1">
                Belum Ada Kelas / Skuad Aktif
              </h3>
              <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                Data kelas atau skuad latihan akan otomatis ditampilkan di sini setelah didaftarkan di sistem.
              </p>
            </div>
          ) : (
            classesData.map((cls) => {
              const isOpen = openClassId === cls.id;
              return (
                <KelasCard
                  key={cls.id}
                  item={cls}
                  isOpen={isOpen}
                  onToggle={handleToggle}
                  renderActions={renderCoachActions(cls.id)}
                />
              );
            })
          )}
        </div>

      </div>
    </div>
  );
}
