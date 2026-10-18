import { useQuery, useQueryClient } from "@tanstack/react-query";
import { achievementsService } from "./achievements.service";
import type { StudentAchievement } from "./achievements.schemas";

export const achievementQueryKeys = {
  all: ["achievements"] as const,
  mine: ["achievements", "mine"] as const,
  detail: (id: string) => ["achievements", "detail", id] as const,
  certificate: (id: string, path: string) => ["achievements", "certificate", id, path] as const,
};

export function useStudentAchievements() {
  return useQuery({
    queryKey: achievementQueryKeys.mine,
    queryFn: async () => {
      const response = await achievementsService.listMine();
      return response.data ?? [];
    },
  });
}

export function useStudentAchievement(id?: string | null) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: achievementQueryKeys.detail(id || "none"),
    enabled: Boolean(id),
    queryFn: async () => {
      if (!id) return null;
      const response = await achievementsService.getById(id);
      return response.data ?? null;
    },
    placeholderData: () => {
      if (!id) return undefined;
      const list = queryClient.getQueryData<StudentAchievement[]>(achievementQueryKeys.mine);
      return list?.find((item) => item.id === id);
    },
  });
}

export function useAchievementCertificate(
  path?: string | null,
  achievementId?: string | null,
) {
  return useQuery({
    queryKey: achievementQueryKeys.certificate(achievementId || "none", path || "none"),
    enabled: Boolean(path),
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      if (!path) return null;
      return achievementsService.loadCertificateImage(path, achievementId);
    },
  });
}
