"use client";

import React, { Suspense } from "react";
import { Search } from "lucide-react";
import { AttendanceHeader } from "./_components/attendance-header";
import { AttendanceSummaryStats } from "./_components/attendance-summary-stats";
import { AttendanceStudentList } from "./_components/attendance-student-list";
import { AttendanceFloatingBar } from "./_components/attendance-floating-bar";
import { AttendanceSquadModal } from "./_components/attendance-squad-modal";
import { useAttendanceData } from "./_utils/use-attendance-data";

export type { AttendanceStatus, Student, SquadItem } from "./_utils/types";

function AttendanceContent() {
  const {
    goBack,
    selectedDate,
    setSelectedDate,
    selectedSquadId,
    setSelectedSquadId,
    isClassModalOpen,
    setIsClassModalOpen,
    isCalendarOpen,
    setIsCalendarOpen,
    modalSearch,
    setModalSearch,
    searchQuery,
    setSearchQuery,
    isSaving,
    isStaff,
    requestedSessionId,
    todayFormatted,
    currentSquad,
    sessionId,
    scheduledDates,
    activeScheduledDates,
    endedScheduledDates,
    presentCount,
    absentCount,
    filteredStudents,
    currentAttendance,
    isSessionClosed,
    isCoachAttended,
    isSessionOpened,
    isOpeningSession,
    handleOpenSession,
    isDataLoading,
    kuFilter,
    setKuFilter,
    kuOptions,
    modalFilteredSquads,
    availableSquads,
    handleSetStatus,
    handleSave,
    isMarkingAll,
    handleMarkAllPresent,
    handleOpenSquadModal,
    handleCheckInCoach,
  } = useAttendanceData();

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-800 pb-36 select-none font-sans">
      {/* 1. TACTICAL HEADER */}
      <AttendanceHeader
        onBack={goBack}
        isStaff={isStaff}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        isCalendarOpen={isCalendarOpen}
        setIsCalendarOpen={setIsCalendarOpen}
        todayFormatted={todayFormatted}
        currentSquad={currentSquad}
        sessionId={sessionId}
        scheduledDates={scheduledDates}
        activeScheduledDates={activeScheduledDates}
        endedScheduledDates={endedScheduledDates}
        onOpenSquadModal={handleOpenSquadModal}
      />

      {/* 2. SUMMARY STATS */}
      <AttendanceSummaryStats presentCount={presentCount} absentCount={absentCount} />

      {/* 3. SEARCH BAR */}
      <div className="px-5 mb-5 relative">
        <Search className="h-4 w-4 text-slate-400 absolute left-8 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          placeholder={`Cari nama pemain di ${currentSquad.shortName}...`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-3.5 bg-white border border-slate-200/80 rounded-2xl text-[13px] font-medium text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all shadow-sm"
        />
      </div>

      {/* 4. STUDENT ATTENDANCE LIST */}
      <AttendanceStudentList
        isLoading={isDataLoading}
        isStaff={isStaff}
        selectedSquadId={selectedSquadId}
        requestedSessionId={requestedSessionId}
        sessionId={sessionId}
        todayFormatted={todayFormatted}
        searchQuery={searchQuery}
        filteredStudents={filteredStudents}
        currentAttendance={currentAttendance}
        isSessionClosed={isSessionClosed}
        isCoachAttended={isCoachAttended}
        isSessionOpened={isSessionOpened}
        isOpeningSession={isOpeningSession}
        isMarkingAll={isMarkingAll}
        onOpenSession={handleOpenSession}
        onMarkAllPresent={handleMarkAllPresent}
        onOpenClassModal={() => setIsClassModalOpen(true)}
        onCheckInCoach={handleCheckInCoach}
        onSetStatus={handleSetStatus}
      />

      {/* 5. FLOATING SAVE BUTTON */}
      {sessionId && filteredStudents.length > 0 && !isSessionClosed && (
        <AttendanceFloatingBar
          totalStudents={currentSquad.students.length}
          attendedCount={presentCount + absentCount}
          isSaving={isSaving}
          squadShortName={currentSquad.shortName}
          isSessionOpened={isSessionOpened}
          isCoachAttended={isCoachAttended}
          onSave={handleSave}
        />
      )}

      {/* 6. BOTTOM SHEET PEMILIHAN TIM (STAFF ONLY) */}
      <AttendanceSquadModal
        isOpen={isStaff && isClassModalOpen}
        onClose={() => setIsClassModalOpen(false)}
        selectedSquadId={selectedSquadId}
        onSelectSquad={setSelectedSquadId}
        kuFilter={kuFilter}
        onSelectKuFilter={setKuFilter}
        kuOptions={kuOptions}
        modalSearch={modalSearch}
        onChangeModalSearch={setModalSearch}
        filteredSquads={modalFilteredSquads}
        totalSquadsCount={availableSquads.length}
      />
    </div>
  );
}

export default function TeacherAttendancePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-400 text-xs">
          Memuat halaman absensi...
        </div>
      }
    >
      <AttendanceContent />
    </Suspense>
  );
}
