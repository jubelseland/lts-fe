import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { leavesService } from "./leaves.service";
import type { StudentLeave, SubmitLeavePayload } from "./leaves.schemas";

export interface CreateLeaveVariables {
  payload: SubmitLeavePayload;
  /** Reuse the same key when the client retries one logical request. */
  idempotencyKey?: string;
}

export const leaveQueryKeys = {
  all: ["student-leaves"] as const,
  mine: (studentScope: string) => ["student-leaves", "mine", studentScope] as const,
  detail: (leaveId: string) => ["student-leaves", "detail", leaveId] as const,
};

export function useStudentLeaves(studentScope?: string | null) {
  return useQuery({
    queryKey: leaveQueryKeys.mine(studentScope || "current"),
    queryFn: async () => {
      const response = await leavesService.listMine();
      return response.data;
    },
  });
}

export function useStudentLeave(leaveId?: string | null) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: leaveQueryKeys.detail(leaveId || "none"),
    enabled: Boolean(leaveId),
    queryFn: async () => {
      if (!leaveId) return null;
      const response = await leavesService.getMineById(leaveId);
      return response.data ?? null;
    },
    placeholderData: () => {
      if (!leaveId) return undefined;
      const lists = queryClient.getQueriesData<StudentLeave[]>({ queryKey: leaveQueryKeys.all });
      for (const [, leaves] of lists) {
        const matchingLeave = leaves?.find((leave) => leave.id === leaveId);
        if (matchingLeave) return matchingLeave;
      }
      return undefined;
    },
  });
}

export function useCreateLeave() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ payload, idempotencyKey }: CreateLeaveVariables) =>
      leavesService.create(payload, idempotencyKey),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: leaveQueryKeys.all }),
  });
}
