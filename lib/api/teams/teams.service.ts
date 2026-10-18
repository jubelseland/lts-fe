import { fetchApi } from "@/lib/api/core/api";
import { isBlankTeamData, normalizeStudentTeam, unwrapTeamPayload } from "./teams.catalog";
import { getMockStudentTeam } from "./teams.mock";
import type { StudentTeam, StudentTeamResponse } from "./teams.schemas";

/**
 * Live contract:
 *   GET /api/v1/pwa/student/team
 * `data` berisi nama tim + coach_assignments, atau `null` jika belum terdaftar.
 * Roster pemain diambil terpisah dari GET /pwa/student/team/students.
 */
const TEAM_API_ENABLED = true;

export type TeamCurrentUserInput = {
  id?: string | null;
  name?: string | null;
};

function asTeam(data: StudentTeam | null, message = "OK"): StudentTeamResponse {
  return { success: true, message, data };
}

function wait<T>(value: T, ms = 160): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

function getErrorStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object" || !("status" in error)) return undefined;
  const status = (error as { status?: unknown }).status;
  return typeof status === "number" ? status : undefined;
}

function isMissingTeamStatus(status?: number) {
  return status === 404 || status === 204;
}

async function fetchStudentTeam() {
  try {
    return await fetchApi<unknown>("/api/v1/pwa/student/team", {
      method: "GET",
      requireAuth: true,
    });
  } catch (err) {
    try {
      return await fetchApi<unknown>("/pwa/student/team", {
        method: "GET",
        requireAuth: true,
      });
    } catch (fallbackError) {
      if (
        isMissingTeamStatus(getErrorStatus(err)) ||
        isMissingTeamStatus(getErrorStatus(fallbackError))
      ) {
        return null;
      }
      throw err;
    }
  }
}

export const teamsService = {
  getMine: async (currentUser?: TeamCurrentUserInput) => {
    if (!TEAM_API_ENABLED) {
      return wait(asTeam(getMockStudentTeam(currentUser)));
    }

    const raw = await fetchStudentTeam();
    const payload = unwrapTeamPayload(raw);
    if (isBlankTeamData(payload)) {
      return asTeam(null, "Siswa belum terdaftar di kelas");
    }

    return asTeam(normalizeStudentTeam(payload), "OK");
  },
};
