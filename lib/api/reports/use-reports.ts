import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { reportsService } from "./reports.service";
import type { StudentReport } from "./reports.schemas";

export const reportQueryKeys = {
  all: ["student-reports"] as const,
  mine: (studentScope: string) => ["student-reports", "mine", studentScope] as const,
  detail: (reportId: string) => ["student-reports", "detail", reportId] as const,
};

export function useStudentReports(studentScope?: string | null) {
  return useQuery({
    queryKey: reportQueryKeys.mine(studentScope || "current"),
    queryFn: async () => {
      const response = await reportsService.listMine();
      return response.data;
    },
  });
}

export function useStudentReport(reportId?: string | null) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: reportQueryKeys.detail(reportId || "none"),
    enabled: Boolean(reportId),
    queryFn: async () => {
      if (!reportId) return null;
      const response = await reportsService.getById(reportId);
      return response.data;
    },
    placeholderData: () => {
      if (!reportId) return undefined;

      const matchingLists = queryClient.getQueriesData<StudentReport[]>({
        queryKey: reportQueryKeys.all,
      });
      for (const [, reports] of matchingLists) {
        const report = reports?.find((item) => item.id === reportId);
        if (report) return report;
      }
      return undefined;
    },
  });
}

export function useDownloadStudentReport() {
  return useMutation({
    mutationFn: ({
      reportId,
      originalName,
    }: {
      reportId: string;
      originalName?: string | null;
    }) => reportsService.download(reportId, originalName),
  });
}
