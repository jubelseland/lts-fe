import { toPwaMediaUrl } from "@/lib/media/pwa-media";

export function isLiveApi(): boolean {
  return (
    !getApiBaseUrl().includes("localhost") &&
    !getApiBaseUrl().includes("127.0.0.1")
  );
}

export function getApiBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_API_BASE_URL || "https://dev.binnabanuafc.com"
  ).replace(/\/+$/, "");
}

/** Same-origin on localhost so browser skips CORS (Next rewrites /api/v1 → staging). */
export function getBrowserApiOrigin(): string {
  if (typeof window === "undefined") return getApiBaseUrl();
  const host = window.location.hostname;
  if (host === "localhost" || host === "127.0.0.1") return "";
  return getApiBaseUrl();
}

export function resolveAvatarUrl(rawUrl?: string | null): string {
  if (!rawUrl || typeof rawUrl !== "string" || !rawUrl.trim()) {
    return "";
  }
  const trimmed = rawUrl.trim();
  if (
    trimmed === "/agim.png" ||
    trimmed === "agim.png" ||
    trimmed.endsWith("/agim.png") ||
    trimmed.toLowerCase().includes("agim")
  ) {
    return "";
  }
  if (
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("/api/pwa-media")
  ) {
    return toPwaMediaUrl(trimmed);
  }
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    return toPwaMediaUrl(trimmed);
  }
  if (
    trimmed.startsWith("/images/") ||
    trimmed.startsWith("/img/") ||
    trimmed.startsWith("/icon") ||
    trimmed.startsWith("/favicon") ||
    trimmed.startsWith("/apple") ||
    trimmed === "/bb.png"
  ) {
    return trimmed;
  }

  const baseUrl = getApiBaseUrl();

  if (trimmed.startsWith("/storage/")) {
    return toPwaMediaUrl(`${baseUrl}${trimmed}`);
  }
  if (trimmed.startsWith("storage/")) {
    return toPwaMediaUrl(`${baseUrl}/${trimmed}`);
  }
  if (trimmed.startsWith("/")) {
    return toPwaMediaUrl(`${baseUrl}/storage${trimmed}`);
  }
  return toPwaMediaUrl(`${baseUrl}/storage/${trimmed}`);
}
