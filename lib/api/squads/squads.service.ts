import { fetchApi } from "@/lib/api/core/api";
import { getMockSquadStudents } from "./squads.mock";
import {
  squadStudentListResponseSchema,
  type SquadStudentListResponse,
} from "./squads.schemas";

/**
 * Live contract:
 *   GET /api/v1/pwa/student/team/students
 */
const SQUAD_API_ENABLED = true;

function asList(
  data: SquadStudentListResponse["data"],
  message = "Daftar siswa dalam tim berhasil diambil",
): SquadStudentListResponse {
  return { success: true, message, data: data ?? [] };
}

function wait<T>(value: T, ms = 160): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

export const squadsService = {
  listStudents: async () => {
    if (!SQUAD_API_ENABLED) {
      return wait(asList(getMockSquadStudents()));
    }

    try {
      const raw = await fetchApi<unknown>("/api/v1/pwa/student/team/students", {
        method: "GET",
        requireAuth: true,
      });
      return squadStudentListResponseSchema.parse(raw);
    } catch (err) {
      try {
        const raw = await fetchApi<unknown>("/pwa/student/team/students", {
          method: "GET",
          requireAuth: true,
        });
        return squadStudentListResponseSchema.parse(raw);
      } catch {
        throw err;
      }
    }
  },
};
