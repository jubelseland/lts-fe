import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { schedulesService } from "./schedules.service";
import type { GetSchedulesParams } from "./schedules.schemas";
import { isAxiosError } from "axios";

export function useCoachSchedules(
  params?: GetSchedulesParams | Record<string, any>,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["schedules", "coach", params],
    queryFn: async () => {
      try {
        const response: any = await schedulesService.getCoachSessions(params);
        if (!response) return [];
        if (Array.isArray(response)) return response;
        if (Array.isArray(response.data)) return response.data;
        if (response.data && Array.isArray(response.data.data)) return response.data.data;
        if (Array.isArray(response.sessions)) return response.sessions;
        if (Array.isArray(response.schedules)) return response.schedules;
        if (Array.isArray(response.items)) return response.items;
        return response.data ?? response;
      } catch (error) {
        if (isAxiosError(error)) {
          throw new Error(error.response?.data?.message || "Gagal mengambil jadwal pelatih");
        }
        throw error;
      }
    },
    enabled: options?.enabled ?? true,
  });
}

export function useCoachSessionDetail(sessionId?: string | null) {
  const id = sessionId?.trim() || "";

  return useQuery({
    queryKey: ["schedules", "coach", "detail", id],
    queryFn: async () => {
      if (!id) return null;
      try {
        const response: any = await schedulesService.getSessionDetail(id);
        if (!response) return null;
        if (response.data && typeof response.data === "object") return response.data;
        return response;
      } catch (error) {
        if (isAxiosError(error)) {
          throw new Error(error.response?.data?.message || "Gagal mengambil detail sesi pelatih");
        }
        throw error;
      }
    },
    enabled: Boolean(id),
  });
}

export function useOpenCoachSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (sessionId: string) => {
      return await schedulesService.openSession(sessionId);
    },
    onSuccess: (_, sessionId) => {
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
      queryClient.invalidateQueries({ queryKey: ["schedules", "coach"] });
      queryClient.invalidateQueries({ queryKey: ["coach", "sessions"] });
      queryClient.invalidateQueries({ queryKey: ["coach", "sessions", sessionId] });
    },
  });
}

export function useCloseCoachSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (sessionId: string) => {
      return await schedulesService.closeSession(sessionId);
    },
    onSuccess: (_, sessionId) => {
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
      queryClient.invalidateQueries({ queryKey: ["schedules", "coach"] });
      queryClient.invalidateQueries({ queryKey: ["coach", "sessions"] });
      queryClient.invalidateQueries({ queryKey: ["coach", "sessions", sessionId] });
    },
  });
}

export function useCoachSessionAttendanceQr(sessionId?: string | null, enabled = true) {
  const id = sessionId?.trim() || "";
  return useQuery({
    queryKey: ["coach", "sessions", id, "attendance", "qr"],
    queryFn: async () => {
      if (!id) return null;
      return await schedulesService.getAttendanceQr(id);
    },
    enabled: Boolean(id) && enabled,
    staleTime: 1000 * 60 * 5, // 5 menit
  });
}
