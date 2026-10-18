"use client";

import { useRouter } from "next/navigation";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useSectionBack } from "@/lib/nav/use-section-back";
import { AttendanceCalendar } from "./_components/attendance-calendar";
import { AttendanceHeader } from "./_components/attendance-header";
import { AttendanceSummaryCards } from "./_components/attendance-summary";
import { ScanQrBanner } from "./_components/scan-qr-banner";
import { useStudentAttendancePage } from "./_utils";

export default function StudentAttendancePage() {
  const router = useRouter();
  const { goBack } = useSectionBack();
  const {
    currentYear,
    currentMonthName,
    periodLabel,
    periodKey,
    periodKeys,
    periodIndex,
    monthSlides,
    canGoPrev,
    canGoNext,
    isLoading,
    summaryStats,
    selectedDateValue,
    selectedRecord,
    todayDate,
    setPeriod,
    handlePrevMonth,
    handleNextMonth,
    selectDate,
  } = useStudentAttendancePage();

  return (
    <div className="flex min-h-screen select-none flex-col bg-slate-50 pb-8 font-sans text-slate-800">
      <AttendanceHeader periodLabel={periodLabel} onBack={goBack} />

      <div className="mx-auto w-full max-w-md space-y-6 p-5">
        <ScanQrBanner onScan={() => router.push("/siswa/scan-qr")} />

        <AttendanceSummaryCards
          monthName={currentMonthName}
          year={currentYear}
          isLoading={isLoading}
          summary={summaryStats}
        />

        <AttendanceCalendar
          monthName={currentMonthName}
          year={currentYear}
          periodKey={periodKey}
          periodKeys={periodKeys}
          periodIndex={periodIndex}
          monthSlides={monthSlides}
          canGoPrev={canGoPrev}
          canGoNext={canGoNext}
          todayDate={todayDate}
          selectedDateValue={selectedDateValue}
          selectedRecord={selectedRecord}
          onPeriodChange={setPeriod}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
          onSelectDate={selectDate}
        />
      </div>

      <MobileDock />
    </div>
  );
}
