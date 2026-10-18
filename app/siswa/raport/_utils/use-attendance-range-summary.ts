"use client";

import { useQueries } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { studentsService } from "@/lib/api/students/students.service";
import { mergeReportAttendanceCharts } from "./attendance-chart";
import type { AttendanceRange } from "./attendance-period";

async function fetchMonthSummary(month: number, year: number) {
  try {
    return (await studentsService.getStudentAttendanceSummary({ month, year })) ?? null;
  } catch (error) {
    if (isAxiosError(error)) {
      console.warn(
        "Gagal mengambil ringkasan absensi siswa:",
        error.response?.data?.message || error.message,
      );
      return null;
    }
    console.warn("Gagal mengambil ringkasan absensi siswa:", error);
    return null;
  }
}

export function useAttendanceRangeSummary(range: AttendanceRange | null, enabled: boolean) {
  const queries = useQueries({
    queries: (range?.months ?? []).map(({ month, year }) => ({
      queryKey: ["student", "attendance-summary", { month, year }] as const,
      queryFn: () => fetchMonthSummary(month, year),
      enabled,
      refetchOnMount: "always" as const,
      refetchOnWindowFocus: true,
      retry: 1,
    })),
  });

  const hasData = queries.some((query) => query.data != null);
  const isPending = enabled && queries.length > 0 && !hasData && queries.some((query) => query.isPending);
  const isFetching = queries.some((query) => query.isFetching);
  const isError =
    enabled &&
    queries.length > 0 &&
    !isPending &&
    queries.every((query) => query.data == null);

  const chart =
    range && (hasData || !isPending)
      ? mergeReportAttendanceCharts(
          queries.map((query) => query.data),
          range.from,
          range.until,
        )
      : null;

  return {
    chart,
    isPending,
    isError,
    isFetching,
    refetch: () => Promise.all(queries.map((query) => query.refetch())),
  };
}
