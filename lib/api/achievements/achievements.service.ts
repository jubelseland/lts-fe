import { fetchApi } from "@/lib/api/core/api";
import { guardedFetch } from "@/lib/subscription/guard";
import { getApiBaseUrl } from "@/lib/auth/config";
import { tokenStore } from "@/lib/auth/token";
import { getMockStudentAchievement, getMockStudentAchievements } from "./achievements.mock";
import {
  studentAchievementDetailResponseSchema,
  studentAchievementListResponseSchema,
  type StudentAchievementDetailResponse,
  type StudentAchievementListResponse,
} from "./achievements.schemas";

/**
 * Live contract:
 *   GET /api/v1/pwa/student/achievements
 *   GET /api/v1/pwa/student/achievements/:id
 */
const ACHIEVEMENT_API_ENABLED = true;

function asList(
  data: StudentAchievementListResponse["data"],
  message = "Berhasil",
): StudentAchievementListResponse {
  return { success: true, message, data: data ?? [] };
}

function asDetail(
  data: StudentAchievementDetailResponse["data"],
  message = "Berhasil",
): StudentAchievementDetailResponse {
  return { success: true, message, data: data ?? null };
}

function wait<T>(value: T, ms = 160): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

async function getJson<T>(path: string) {
  return fetchApi<T>(path, { method: "GET", requireAuth: true });
}

function isDirectMediaUrl(path: string) {
  return (
    (path.startsWith("http://") || path.startsWith("https://")) &&
    !path.includes("/storage/")
  ) || path.startsWith("data:") || path.startsWith("blob:");
}

function certificateCandidates(path: string, achievementId?: string | null) {
  const base = getApiBaseUrl();
  const trimmed = path.replace(/^\/+/, "");
  const encoded = encodeURIComponent(trimmed);
  const urls: string[] = [];
  if (achievementId) {
    urls.push(
      `${base}/api/v1/pwa/student/achievements/${achievementId}/certificate`,
      `${base}/pwa/student/achievements/${achievementId}/certificate`,
    );
  }
  if (typeof window !== "undefined") {
    urls.push(`${window.location.origin}/api/pwa-media?path=${encoded}`);
  }
  urls.push(`${base}/storage/${trimmed}`, `${base}/${trimmed}`);
  return urls;
}

async function fetchAsImage(url: string) {
  const token = tokenStore.get();
  const response = await guardedFetch(url, {
    method: "GET",
    headers: {
      Accept: "image/*,application/octet-stream,*/*",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!response.ok) return null;
  const type = response.headers.get("content-type") || "";
  if (type.includes("application/json") || type.includes("text/html")) return null;
  const blob = await response.blob();
  if (blob.size < 64) return null;
  if (type.startsWith("image/") || blob.type.startsWith("image/") || type.includes("octet-stream")) {
    return URL.createObjectURL(blob);
  }
  return null;
}

export const achievementsService = {
  listMine: async () => {
    if (!ACHIEVEMENT_API_ENABLED) {
      return wait(asList(getMockStudentAchievements()));
    }

    try {
      const raw = await getJson<unknown>("/api/v1/pwa/student/achievements");
      return studentAchievementListResponseSchema.parse(raw);
    } catch (err) {
      try {
        const raw = await getJson<unknown>("/pwa/student/achievements");
        return studentAchievementListResponseSchema.parse(raw);
      } catch {
        throw err;
      }
    }
  },

  getById: async (id: string) => {
    if (!ACHIEVEMENT_API_ENABLED) {
      return wait(asDetail(getMockStudentAchievement(id)));
    }

    try {
      const raw = await getJson<unknown>(`/api/v1/pwa/student/achievements/${id}`);
      return studentAchievementDetailResponseSchema.parse(raw);
    } catch (err) {
      try {
        const raw = await getJson<unknown>(`/pwa/student/achievements/${id}`);
        return studentAchievementDetailResponseSchema.parse(raw);
      } catch {
        throw err;
      }
    }
  },

  loadCertificateImage: async (path: string, achievementId?: string | null) => {
    const trimmed = path.trim();
    if (!trimmed) return null;
    if (isDirectMediaUrl(trimmed)) return trimmed;

    for (const url of certificateCandidates(trimmed, achievementId)) {
      try {
        const imageUrl = await fetchAsImage(url);
        if (imageUrl) return imageUrl;
      } catch {
        // try the next candidate
      }
    }

    return null;
  },
};
