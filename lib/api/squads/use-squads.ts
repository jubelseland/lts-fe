import { useQuery } from "@tanstack/react-query";
import { squadsService } from "./squads.service";

export const squadQueryKeys = {
  all: ["squads"] as const,
  students: ["squads", "students", "mine"] as const,
};

export function useSquadStudents(enabled = true) {
  return useQuery({
    queryKey: squadQueryKeys.students,
    enabled,
    queryFn: async () => {
      const response = await squadsService.listStudents();
      return response.data ?? [];
    },
  });
}
