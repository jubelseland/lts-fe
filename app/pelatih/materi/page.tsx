"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { useSessionMaterial } from "@/lib/api/materials/use-materials";
import { MateriDetailView } from "@/components/features/materi/materi-detail-view";
import type { SquadItem } from "@/lib/api/coach/coach-attendance.types";

import {
  getMondayOfWeek,
  useCoachMateriData,
  type FilterScope,
  type TrainingMaterial,
} from "./_utils";

export * from "./_utils";

import { CoachMateriHeader } from "./_components/coach-materi-header";
import { CoachSquadBanner } from "./_components/coach-squad-banner";
import { MateriPeriodNavigator } from "./_components/materi-period-navigator";
import { MateriListSection } from "./_components/materi-list-section";
import { SquadSelectionBottomSheet } from "./_components/squad-selection-bottom-sheet";

export default function CoachMateriPage() {
  const router = useRouter();
  const user = usePwaUserStore((state) => state.user);

  const isStaff =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  // State Filter & Skuad
  const [selectedSquadId, setSelectedSquadId] = useState<string>("");
  const [selectedAgeClassId, setSelectedAgeClassId] = useState<string | number | undefined>(undefined);
  const [isSquadModalOpen, setIsSquadModalOpen] = useState(false);
  const [kuFilter, setKuFilter] = useState<string>("ALL");
  const [modalSearch, setModalSearch] = useState("");

  // Mode Filter & Navigasi Tanggal
  const [filterScope, setFilterScope] = useState<FilterScope>("all");
  const [currentWeekMonday, setCurrentWeekMonday] = useState<Date>(() => getMondayOfWeek(new Date()));
  const [currentMonthDate, setCurrentMonthDate] = useState<Date>(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });

  // State Detail Materi
  const [selectedMaterial, setSelectedMaterial] = useState<TrainingMaterial | null>(null);

  const { data: materialDetail, isLoading: isMaterialLoading } = useSessionMaterial(
    selectedMaterial?.id,
    { title: selectedMaterial?.title }
  );

  // Hook Data Materi Terpusat
  const {
    currentCoachName,
    dynamicKuOptions,
    availableSquads,
    displayedCoachSquadTitle,
    currentSquad,
    modalFilteredSquads,
    isSchedulesLoading,
    refetchSchedules,
    weekRangeTitle,
    monthTitle,
    currentScopeLabel,
    groupedSections,
    totalCount,
    resolveSquadName,
  } = useCoachMateriData({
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
  });

  const handleSelectSquad = (squad: SquadItem) => {
    setSelectedSquadId(squad.id);
    setSelectedAgeClassId(squad.ageClassId);
    setIsSquadModalOpen(false);
    toast.info(`Memuat silabus: ${squad.shortName}`, {
      description: `Materi latihan untuk ${squad.name}`,
      duration: 1800,
    });
  };

  const handlePrevWeek = () => {
    const next = new Date(currentWeekMonday);
    next.setDate(currentWeekMonday.getDate() - 7);
    setCurrentWeekMonday(next);
  };

  const handleNextWeek = () => {
    const next = new Date(currentWeekMonday);
    next.setDate(currentWeekMonday.getDate() + 7);
    setCurrentWeekMonday(next);
  };

  const handlePrevMonth = () => {
    const next = new Date(currentMonthDate);
    next.setMonth(currentMonthDate.getMonth() - 1);
    setCurrentMonthDate(next);
  };

  const handleNextMonth = () => {
    const next = new Date(currentMonthDate);
    next.setMonth(currentMonthDate.getMonth() + 1);
    setCurrentMonthDate(next);
  };

  // Tampilan Detail Materi
  if (selectedMaterial) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
        <div className="bg-white px-4 sm:px-5 pt-5 pb-3.5 sticky top-0 z-30 shadow-xs border-b border-slate-100 transition-all">
          <div className="flex items-center space-x-2.5 sm:space-x-3.5 min-w-0 flex-1 max-w-lg mx-auto w-full">
            <button
              onClick={() => setSelectedMaterial(null)}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 flex items-center justify-center text-slate-700 transition-all shadow-xs cursor-pointer flex-shrink-0"
              aria-label="Kembali"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 leading-tight whitespace-nowrap">
                Detail Materi Latihan
              </h1>
            </div>
          </div>
        </div>

        <MateriDetailView
          session={{
            id: selectedMaterial.id,
            materi: selectedMaterial.title,
            dayName: selectedMaterial.dayName ? selectedMaterial.dayName.replace(/^Hari\s+/i, "") : "Hari Latihan",
            fullDate: selectedMaterial.dateStr || "Sesi Reguler",
            time:
              selectedMaterial.time ||
              (selectedMaterial.session?.start_time && selectedMaterial.session?.end_time
                ? `${selectedMaterial.session.start_time} - ${selectedMaterial.session.end_time}`
                : "-"),
            location:
              selectedMaterial.location ||
              selectedMaterial.session?.location ||
              selectedMaterial.session?.field ||
              "-",
            coach:
              selectedMaterial.coach ||
              selectedMaterial.session?.coach_profile?.full_name ||
              selectedMaterial.session?.coach_profile?.name ||
              selectedMaterial.session?.coach_profile?.coach_name ||
              selectedMaterial.session?.coach_profile?.employee?.full_name ||
              selectedMaterial.session?.coach?.name ||
              "Belum ditentukan",
            ku:
              selectedMaterial.ku ||
              resolveSquadName(selectedMaterial.session) ||
              selectedMaterial.session?.batch?.name ||
              selectedMaterial.session?.squad?.name ||
              displayedCoachSquadTitle,
            training_focus_description:
              selectedMaterial.session?.training_focus_description ||
              selectedMaterial.session?.trainingFocusDescription ||
              (selectedMaterial as any).training_focus_description,
            session: selectedMaterial.session,
          }}
          material={materialDetail}
          isLoading={isMaterialLoading}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-28 select-none font-sans">
      {/* Header Utama */}
      <CoachMateriHeader
        onBack={() => router.push("/pelatih/dashboard")}
        filterScope={filterScope}
        onFilterScopeChange={setFilterScope}
        currentScopeLabel={currentScopeLabel}
      />

      {/* Banner Skuad */}
      <CoachSquadBanner
        isStaff={isStaff}
        currentSquad={currentSquad}
        displayedCoachSquadTitle={displayedCoachSquadTitle}
        currentCoachName={currentCoachName}
        isSchedulesLoading={isSchedulesLoading}
        onOpenSquadModal={() => {
          setKuFilter(currentSquad?.ku || "ALL");
          setModalSearch("");
          setIsSquadModalOpen(true);
        }}
      />

      {/* Konten Utama */}
      <div className="p-4 sm:p-5 max-w-lg mx-auto w-full space-y-4">
        {/* Navigasi Rentang Waktu (Mingguan & Bulanan) */}
        <MateriPeriodNavigator
          filterScope={filterScope}
          weekRangeTitle={weekRangeTitle}
          monthTitle={monthTitle}
          onPrevWeek={handlePrevWeek}
          onNextWeek={handleNextWeek}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
        />

        {/* Daftar Materi */}
        <MateriListSection
          displayedCoachSquadTitle={displayedCoachSquadTitle}
          currentScopeLabel={currentScopeLabel}
          currentCoachName={currentCoachName}
          totalCount={totalCount}
          isSchedulesLoading={isSchedulesLoading}
          groupedSections={groupedSections}
          filterScope={filterScope}
          onRefreshSchedules={refetchSchedules}
          onSelectMaterial={(item) => setSelectedMaterial(item)}
        />
      </div>

      {/* Bottom Sheet Pemilihan Skuad */}
      <SquadSelectionBottomSheet
        isOpen={isStaff && isSquadModalOpen}
        onClose={() => setIsSquadModalOpen(false)}
        kuFilter={kuFilter}
        onKuFilterChange={(ku, ageClassId) => {
          setKuFilter(ku);
          setSelectedAgeClassId(ageClassId);
        }}
        dynamicKuOptions={dynamicKuOptions}
        modalSearch={modalSearch}
        onModalSearchChange={setModalSearch}
        selectedSquadId={selectedSquadId}
        modalFilteredSquads={modalFilteredSquads}
        availableSquads={availableSquads}
        onSelectSquad={handleSelectSquad}
      />
    </div>
  );
}
