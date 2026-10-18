"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  useOpenCoachSession,
  useCloseCoachSession,
} from "@/lib/api/schedules/use-schedules";
import { useSessionMaterial } from "@/lib/api/materials/use-materials";
import { MateriDetailView } from "@/components/features/materi/materi-detail-view";
import { CoachSessionQrModal } from "@/components/features/schedules/coach-session-qr-modal";
import { AdminRescheduleModal } from "@/components/features/schedules/admin-reschedule-modal";
import { AdminCancelSessionModal } from "@/components/features/schedules/admin-cancel-session-modal";
import { usePwaUserStore } from "@/store/pwa-user-store";

import {
  MONTH_SHORT_NAMES,
  getMondayOfWeek,
  useCoachScheduleData,
  type FilterScope,
  type TrainingSession,
} from "./_utils";

export * from "./_utils";

import { CoachJadwalHeader } from "./_components/coach-jadwal-header";
import { SquadSelectionModal } from "./_components/squad-selection-modal";
import { SessionsList } from "./_components/sessions-list";

export default function TeacherSchedulePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = usePwaUserStore((state) => state.user);

  // HANYA true jika aktif sebagai Staff/Employee/Admin. Jika Pelatih (coach), isStaff PASTI FALSE!
  const roleStr = String(user?.role || "").toLowerCase();
  const rolesList = (user?.roles ?? []).map((r) => String(r).toLowerCase());
  const activeActor = String(user?.active_actor || "").toLowerCase();

  const isStaff =
    activeActor === "employee" ||
    activeActor === "admin" ||
    (activeActor !== "coach" && (
      roleStr === "employee" ||
      roleStr === "staff" ||
      roleStr === "pegawai" ||
      roleStr === "admin" ||
      roleStr === "superadmin" ||
      rolesList.some((r) => /employee|staff|pegawai|admin|superadmin/i.test(r))
    ));
  const isAdmin = isStaff;

  // Filter & State Pemilihan Skuad
  const [selectedSquadId, setSelectedSquadId] = useState<string>("");
  const [selectedAgeClassId, setSelectedAgeClassId] = useState<string | number | undefined>(undefined);
  const [isSquadModalOpen, setIsSquadModalOpen] = useState(false);
  const [kuFilter, setKuFilter] = useState<string>("ALL");
  const [modalSearch, setModalSearch] = useState("");

  // Modal Actions & Materi
  const [rescheduleTargetSession, setRescheduleTargetSession] = useState<TrainingSession | null>(null);
  const [cancelTargetSession, setCancelTargetSession] = useState<TrainingSession | null>(null);
  const [filterScope, setFilterScope] = useState<FilterScope>("weekly");
  const [selectedMateriSession, setSelectedMateriSession] = useState<TrainingSession | null>(null);

  const { data: materialDetail, isLoading: isMaterialLoading } = useSessionMaterial(
    selectedMateriSession?.id,
    { title: selectedMateriSession?.materi }
  );

  // Kalender Navigation State
  const [currentWeekMonday, setCurrentWeekMonday] = useState<Date>(() => getMondayOfWeek(new Date()));
  const [currentMonthDate, setCurrentMonthDate] = useState<Date>(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  // QR Bottom Sheet & Override Status Lokal
  const [activeQrSession, setActiveQrSession] = useState<TrainingSession | null>(null);
  const [sessionStatusOverrides, setSessionStatusOverrides] = useState<Record<string, "scheduled" | "opened" | "completed" | "cancelled">>({});

  // Auto-focus tanggal dari query parameter (?date=YYYY-MM-DD)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const dateParam = params.get("date");
    if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      const parts = dateParam.split("-").map(Number);
      const parsedDate = new Date(parts[0], parts[1] - 1, parts[2]);
      if (!isNaN(parsedDate.getTime())) {
        setSelectedDay(dateParam);
        setCurrentWeekMonday(getMondayOfWeek(parsedDate));
        const mDate = new Date(parsedDate);
        mDate.setDate(1);
        setCurrentMonthDate(mDate);
      }
    }
  }, []);

  // Hook terpusat untuk kalkulasi data jadwal, filter, dan skuad
  const {
    dynamicKuOptions,
    availableSquads,
    currentSquad,
    modalFilteredSquads,
    isSchedulesLoading,
    coachSquadInfo,
    allSessions,
    weekDays,
    weekRangeTitle,
    monthTitle,
    filteredSessions,
  } = useCoachScheduleData({
    user,
    isStaff,
    selectedSquadId,
    setSelectedSquadId,
    selectedAgeClassId,
    setSelectedAgeClassId,
    kuFilter,
    modalSearch,
    filterScope,
    currentWeekMonday,
    currentMonthDate,
    selectedDay,
    sessionStatusOverrides,
  });

  const openSessionMutation = useOpenCoachSession();
  const closeSessionMutation = useCloseCoachSession();

  // Handler membuka absensi sesi latihan
  const handleOpenSession = async (session: TrainingSession) => {
    // Validasi Prasyarat: Pelatih/pegawai harus sudah melakukan absen masuk (check-in)
    if (!session.hasCoachAttended) {
      toast.warning("Wajib Absen Masuk", {
        description: "Silakan absen masuk terlebih dahulu.",
        duration: 3500,
      });
      return;
    }

    const toastId = toast.loading("Membuka absensi sesi...");
    try {
      await openSessionMutation.mutateAsync(session.id);
      setSessionStatusOverrides((prev) => ({ ...prev, [session.id]: "opened" }));
      setActiveQrSession({ ...session, status: "opened" });
      toast.success("Absensi sesi dibuka!", { id: toastId, duration: 2500 });
    } catch (err: any) {
      toast.error("Gagal membuka absensi sesi", {
        id: toastId,
        description: err?.message || "Silakan coba beberapa saat lagi.",
        duration: 3500,
      });
    }
  };

  // Handler menyelesaikan sesi latihan
  const handleCompleteSession = async (session: TrainingSession) => {
    const toastId = toast.loading("Menyelesaikan sesi...");
    try {
      await closeSessionMutation.mutateAsync(session.id);
      setSessionStatusOverrides((prev) => ({ ...prev, [session.id]: "completed" }));
      if (activeQrSession?.id === session.id) {
        setActiveQrSession(null);
      }
      toast.success("Sesi latihan selesai!", { id: toastId, duration: 2500 });
    } catch (err: any) {
      setSessionStatusOverrides((prev) => ({ ...prev, [session.id]: "completed" }));
      if (activeQrSession?.id === session.id) {
        setActiveQrSession(null);
      }
      toast.error("Kendala sinkronisasi status ke server", {
        id: toastId,
        description: err?.message || "Sesi diselesaikan dengan status lokal.",
        duration: 3500,
      });
    }
  };

  const handleShowQr = (session: TrainingSession) => {
    setActiveQrSession(session);
  };

  const handlePrevWeek = () => {
    setSelectedDay(null);
    const next = new Date(currentWeekMonday);
    next.setDate(currentWeekMonday.getDate() - 7);
    setCurrentWeekMonday(next);
  };

  const handleNextWeek = () => {
    setSelectedDay(null);
    const next = new Date(currentWeekMonday);
    next.setDate(currentWeekMonday.getDate() + 7);
    setCurrentWeekMonday(next);
  };

  const handlePrevMonth = () => {
    setSelectedDay(null);
    const next = new Date(currentMonthDate);
    next.setMonth(currentMonthDate.getMonth() - 1);
    setCurrentMonthDate(next);
  };

  const handleNextMonth = () => {
    setSelectedDay(null);
    const next = new Date(currentMonthDate);
    next.setMonth(currentMonthDate.getMonth() + 1);
    setCurrentMonthDate(next);
  };

  const currentScopeLabel = useMemo(() => {
    if (filterScope === "weekly") return "Mingguan";
    if (filterScope === "monthly") return "Bulanan";
    return "Periode";
  }, [filterScope]);

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-8 select-none font-sans">
      {/* HEADER UTAMA */}
      <CoachJadwalHeader
        isStaff={isStaff}
        selectedMateriSession={selectedMateriSession}
        onBack={() => {
          if (selectedMateriSession) {
            setSelectedMateriSession(null);
            return;
          }
          router.push("/pelatih/dashboard");
        }}
        filterScope={filterScope}
        onFilterScopeChange={setFilterScope}
        currentScopeLabel={currentScopeLabel}
        currentSquad={currentSquad}
        onOpenSquadModal={() => setIsSquadModalOpen(true)}
        coachSquadTitle={coachSquadInfo.title}
        isSchedulesLoading={isSchedulesLoading}
        weekRangeTitle={weekRangeTitle}
        onPrevWeek={handlePrevWeek}
        onNextWeek={handleNextWeek}
        weekDays={weekDays}
        selectedDay={selectedDay}
        onSelectDay={(iso, dateObj, dayFull, dateNum) => {
          setSelectedDay(iso);
          if (iso && dayFull && dateObj && dateNum) {
            toast.info(`Memilih ${dayFull}, ${dateNum} ${MONTH_SHORT_NAMES[dateObj.getMonth()]}`, {
              duration: 1000,
            });
          } else if (iso) {
            toast.info(`Memilih tanggal ${iso}`, { duration: 1000 });
          } else {
            toast.info("Menampilkan semua sesi", { duration: 1000 });
          }
        }}
        currentMonthDate={currentMonthDate}
        onPrevMonth={handlePrevMonth}
        onNextMonth={handleNextMonth}
        monthTitle={monthTitle}
        allSessions={allSessions}
      />

      {/* BODY KONTEN */}
      {selectedMateriSession ? (
        <MateriDetailView
          session={{
            id: selectedMateriSession.id,
            materi: selectedMateriSession.materi,
            dayName: selectedMateriSession.dayName,
            fullDate: selectedMateriSession.fullDate,
            time: selectedMateriSession.time,
            location: selectedMateriSession.location,
            coach: selectedMateriSession.coach,
            ku: selectedMateriSession.ku,
          }}
          material={materialDetail}
          isLoading={isMaterialLoading}
        />
      ) : (
        <SessionsList
          isLoading={isSchedulesLoading}
          filteredSessions={filteredSessions}
          selectedDay={selectedDay}
          onClearSelectedDay={() => setSelectedDay(null)}
          isAdmin={isAdmin}
          onReschedule={(s) => setRescheduleTargetSession(s)}
          onCancel={(s) => setCancelTargetSession(s)}
          onOpenMateri={(item) => {
            setSelectedMateriSession(item);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onOpenSession={handleOpenSession}
          onCompleteSession={handleCompleteSession}
          onViewAttendance={(item) =>
            router.push(`/pelatih/absensi?session_id=${encodeURIComponent(item.id)}&view=true`)
          }
          onShowQr={handleShowQr}
        />
      )}

      {/* DRAWER QR CODE PRESENSI */}
      <CoachSessionQrModal
        session={activeQrSession}
        isOpen={Boolean(activeQrSession)}
        onClose={() => setActiveQrSession(null)}
        onCompleteSession={handleCompleteSession}
      />

      {/* DRAWER PEMILIHAN SKUAD (STAFF) */}
      <SquadSelectionModal
        isOpen={isStaff && isSquadModalOpen}
        onClose={() => setIsSquadModalOpen(false)}
        selectedSquadId={selectedSquadId}
        onSelectSquad={(squad) => {
          setSelectedSquadId(squad.id);
          if (squad.ageClassId) {
            setSelectedAgeClassId(squad.ageClassId);
          }
          if (squad.ku && squad.ku !== "-") {
            setKuFilter(squad.ku);
          }
          setIsSquadModalOpen(false);
          toast.success(`Jadwal beralih ke ${squad.ku} (${squad.teamName})`);
        }}
        kuFilter={kuFilter}
        onKuFilterChange={(ku, ageClassId) => {
          setKuFilter(ku);
          setSelectedAgeClassId(ageClassId);
        }}
        dynamicKuOptions={dynamicKuOptions}
        modalSearch={modalSearch}
        onModalSearchChange={setModalSearch}
        modalFilteredSquads={modalFilteredSquads}
        availableSquads={availableSquads}
      />

      {/* MODAL EDIT SESI (RESCHEDULE) */}
      <AdminRescheduleModal
        session={rescheduleTargetSession}
        isOpen={Boolean(rescheduleTargetSession)}
        onClose={() => setRescheduleTargetSession(null)}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ["schedules"] });
          queryClient.invalidateQueries({ queryKey: ["employee", "sessions"] });
        }}
        onCancelSuccess={(sessionId) => {
          setSessionStatusOverrides((prev) => ({ ...prev, [sessionId]: "cancelled" }));
          queryClient.invalidateQueries({ queryKey: ["schedules"] });
          queryClient.invalidateQueries({ queryKey: ["employee", "sessions"] });
        }}
      />

      {/* MODAL BATALKAN SESI ADMIN */}
      <AdminCancelSessionModal
        session={cancelTargetSession}
        isOpen={Boolean(cancelTargetSession)}
        onClose={() => setCancelTargetSession(null)}
        onSuccess={(sessionId) => {
          setSessionStatusOverrides((prev) => ({ ...prev, [sessionId]: "cancelled" }));
          queryClient.invalidateQueries({ queryKey: ["schedules"] });
        }}
      />
    </div>
  );
}
