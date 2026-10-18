import { fetchApi } from "@/lib/api/core/api";
import { usePwaUserStore } from "@/store/pwa-user-store";
import { extractMaterialFromSession } from "./materials.catalog";
import { getMockMaterial } from "./materials.mock";
import type {
  MaterialSessionHint,
  TrainingMaterial,
  TrainingMaterialResponse,
} from "./materials.schemas";

/**
 * Live path uses coach or student session detail:
 *   GET /api/v1/pwa/coach/sessions/:id
 *   GET /api/v1/pwa/student/sessions/:id
 */
const MATERI_API_ENABLED = true;

function asMaterial(data: TrainingMaterial | null, message = "OK"): TrainingMaterialResponse {
  return { success: true, message, data };
}

function wait<T>(value: T, ms = 160): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

function emptyMaterial(sessionId: string, hint?: MaterialSessionHint): TrainingMaterial {
  const title = hint?.title?.trim() && hint.title !== "-" ? hint.title.trim() : "Materi Latihan";
  return {
    id: `materi-${sessionId}`,
    session_id: sessionId,
    title,
    description: null,
    objective: null,
    focus: title,
    duration_minutes: null,
    steps: [],
    equipment: [],
    notes: null,
  };
}

function getSessionActor() {
  const user = usePwaUserStore.getState().user;
  const isEmployee =
    user?.active_actor === "employee" ||
    (user?.active_actor !== "coach" && (user?.role === "employee" || user?.role === "admin"));

  if (isEmployee) return "employee";
  if (user?.active_actor === "student") return "student";
  return "coach";
}

async function fetchSessionDetail(sessionId: string) {
  const actor = getSessionActor();
  return await fetchApi<unknown>(`/api/v1/pwa/${actor}/sessions/${sessionId}`, {
    method: "GET",
    headers: { "X-Active-Actor": actor },
    requireAuth: true,
  });
}

export const materialsService = {
  getBySessionId: async (sessionId: string, hint?: MaterialSessionHint) => {
    if (!MATERI_API_ENABLED) {
      return wait(asMaterial(getMockMaterial(sessionId, hint?.title)));
    }

    try {
      const payload = await fetchSessionDetail(sessionId);
      return asMaterial(extractMaterialFromSession(payload, sessionId, hint));
    } catch {
      return asMaterial(emptyMaterial(sessionId, hint));
    }
  },
};
