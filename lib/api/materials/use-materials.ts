import { useQuery } from "@tanstack/react-query";
import { materialsService } from "./materials.service";
import type { MaterialSessionHint } from "./materials.schemas";

export const materialQueryKeys = {
  all: ["materials"] as const,
  session: (sessionId: string) => ["materials", "session", sessionId] as const,
};

export function useSessionMaterial(sessionId?: string | null, hint?: MaterialSessionHint) {
  const id = sessionId?.trim() || "";

  return useQuery({
    queryKey: [...materialQueryKeys.session(id || "none"), hint?.title || ""],
    queryFn: async () => {
      const response = await materialsService.getBySessionId(id, hint);
      return response.data ?? null;
    },
    enabled: Boolean(id),
  });
}
