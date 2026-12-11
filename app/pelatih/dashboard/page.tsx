"use client";

import { MobileDock } from "@/components/layouts/mobile-dock";
import { HomeBannerCarousel } from "@/components/features/student/home-banner-carousel";
import { SquadSelectionModal } from "@/app/pelatih/jadwal/_components/squad-selection-modal";
import { useSsbProfile } from "@/lib/api/home/use-home";
import { RenewalBanner } from "@/components/subscription/renewal-banner";
import { useSubscription } from "@/lib/subscription/use-subscription";
import { DashboardHeader } from "./_components/dashboard-header";
import { QuickActions } from "./_components/quick-actions";
import { StaffSquadBanner } from "./_components/staff-squad-banner";
import { DailySummary } from "./_components/daily-summary";
import { SchedulePreview } from "./_components/schedule-preview";
import { LeavePreview } from "./_components/leave-preview";
import { AnnouncementPreview } from "./_components/announcement-preview";
import { MaterialSessionDetail } from "./_components/material-session-detail";
import { useDashboardData } from "./_utils/use-dashboard-data";

export default function TeacherDashboardPage() {
  const {
    router,
    isStaff,
    displayName,
    profile,
    user,
    unreadCount,
    selectedMaterialSession,
    setSelectedMaterialSession,
    materialDetail,
    isMaterialLoading,
    today,
    selectedDay,
    setSelectedDay,
    currentWeekMonday,
    setCurrentWeekMonday,
    selectedSquadId,
    selectedAgeClassId,
    isSquadModalOpen,
    setIsSquadModalOpen,
    kuFilter,
    modalSearch,
    setModalSearch,
    dynamicKuOptions,
    availableSquads,
    currentSquad,
    modalFilteredSquads,
    allSchedulesList,
    isSchedulesLoading,
    scheduleTitle,
    studentLeaves,
    isStudentLeavesLoading,
    pendingLeavesCount,
    pendingInjuriesCount,
    totalActiveSquads,
    sessionStudentStats,
    isSquadsLoading,
    targetSquadId,
    isSquadSummaryLoading,
    handleSelectSquad,
    handleSelectAllSquads,
    handleKuFilterChange,
  } = useDashboardData();
  const { data: ssbProfile } = useSsbProfile();
  const { has } = useSubscription();
  const rawSsbName = ssbProfile?.name?.trim() || "";
  const ssbName =
    !rawSsbName || rawSsbName.toLowerCase().includes("binna")
      ? "Liga Top Skor"
      : rawSsbName.replace(/\bSSB\b/g, "Akademi");
  const ssbImage =
    !ssbProfile?.image || ssbProfile.image.toLowerCase().includes("binna")
      ? "/images/logo-lts-emblem.png"
      : ssbProfile.image;

  if (selectedMaterialSession) {
    return (
      <MaterialSessionDetail
        session={selectedMaterialSession}
        material={materialDetail}
        isLoading={isMaterialLoading}
        onBack={() => setSelectedMaterialSession(null)}
      />
    );
  }

  return (
    <div className="flex flex-col min-h-dvh bg-white text-slate-800 pb-28 select-none font-sans">
      <DashboardHeader
        isStaff={isStaff}
        ssbName={ssbName}
        ssbImage={ssbImage}
        displayName={displayName}
        avatarUrl={
          profile?.photo_url || profile?.avatar_url || user?.avatar_url
        }
        unreadCount={unreadCount}
        onOpenNotifications={() => router.push("/pelatih/notifikasi")}
        onOpenProfile={() => router.push("/pelatih/dashboard/akun")}
      >
        <HomeBannerCarousel detailBasePath="/pelatih/banner" />
      </DashboardHeader>

      <main className="relative z-20 -mt-10 space-y-6 px-5">
        <RenewalBanner />
        <QuickActions
          pendingLeavesCount={pendingLeavesCount}
          pendingInjuriesCount={pendingInjuriesCount}
          onOpenAttendance={() => router.push("/pelatih/absensi")}
          onOpenLeaves={() => router.push("/pelatih/izin")}
          onOpenMaterials={() => router.push("/pelatih/materi")}
          onOpenInjuries={() => router.push("/pelatih/cidera")}
        />

        {/* PILIHAN TIM / SKUAD UNTUK OFFICIAL (STAFF) */}
        {isStaff && has("training") && (
          <StaffSquadBanner
            currentSquad={currentSquad}
            onOpenModal={() => setIsSquadModalOpen(true)}
          />
        )}

        {has("training") && (
          <>
        <DailySummary
          totalActivePlayers={totalActiveSquads}
          presentPlayers={sessionStudentStats.presentPlayers}
          attendanceRate={sessionStudentStats.attendanceRate}
          isLoading={
            isSquadsLoading ||
            isSchedulesLoading ||
            (Boolean(targetSquadId) && isSquadSummaryLoading)
          }
        />

        <SchedulePreview
          schedules={allSchedulesList}
          availableSquads={availableSquads}
          isLoading={isSchedulesLoading}
          title={scheduleTitle}
          onOpenSchedule={() => router.push("/pelatih/jadwal")}
          onOpenMaterials={() => router.push("/pelatih/materi")}
          onOpenMaterial={setSelectedMaterialSession}
          selectedDay={selectedDay}
          onSelectDay={(dayIso) => {
            setSelectedDay(dayIso || today);
          }}
          currentWeekMonday={currentWeekMonday}
          onWeekChange={setCurrentWeekMonday}
          selectedSquadId={isStaff ? selectedSquadId : undefined}
          selectedAgeClassId={isStaff ? selectedAgeClassId : undefined}
        />
          </>
        )}

        {has("personnel_attendance") && (
          <LeavePreview
            leaves={studentLeaves}
            isLoading={isStudentLeavesLoading}
            onOpenLeaves={() => router.push("/pelatih/izin")}
          />
        )}

        {has("announcement") && (
          <AnnouncementPreview
            onOpen={(id) => router.push(`/pelatih/pengumuman/${id}`)}
          />
        )}
      </main>

      {/* SQUAD SELECTION MODAL (OFFICIAL / STAFF) */}
      <SquadSelectionModal
        isOpen={isStaff && isSquadModalOpen}
        onClose={() => setIsSquadModalOpen(false)}
        selectedSquadId={selectedSquadId}
        onSelectSquad={handleSelectSquad}
        onSelectAll={handleSelectAllSquads}
        kuFilter={kuFilter}
        onKuFilterChange={handleKuFilterChange}
        dynamicKuOptions={dynamicKuOptions}
        modalSearch={modalSearch}
        onModalSearchChange={setModalSearch}
        modalFilteredSquads={modalFilteredSquads}
        availableSquads={availableSquads}
      />

      <MobileDock />
    </div>
  );
}
