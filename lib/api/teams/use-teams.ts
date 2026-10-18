import { useQuery } from "@tanstack/react-query";
import { teamsService, type TeamCurrentUserInput } from "./teams.service";

export const teamQueryKeys = {
  all: ["teams"] as const,
  mine: (userId?: string | null) => ["teams", "mine", userId || "current"] as const,
};

export function useStudentTeam(currentUser?: TeamCurrentUserInput) {
  return useQuery({
    queryKey: teamQueryKeys.mine(currentUser?.id),
    queryFn: async () => {
      const response = await teamsService.getMine(currentUser);
      return response.data ?? null;
    },
    retry: 1,
  });
}
