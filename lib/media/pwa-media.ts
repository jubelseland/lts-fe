/**
 * iOS standalone PWA blocks third-party hosts (R2, API storage).
 * Same-origin `/api/pwa-media` is first-party for images AND PDFs.
 */

function decodeNestedTarget(value: string): string | null {
  try {
    if (value.startsWith("/api/pwa-media")) {
      return new URL(value, "http://local.invalid").searchParams.get("url");
    }
    if (/^https?:\/\//i.test(value)) {
      const remote = new URL(value);
      if (remote.pathname.includes("/api/pwa-media")) {
        return remote.searchParams.get("url");
      }
    }
    const marker = "/api/pwa-media?url=";
    const at = value.indexOf(marker);
    if (at >= 0) {
      return decodeURIComponent(value.slice(at + marker.length));
    }
  } catch {
    return null;
  }
  return null;
}

export function unwrapMediaUrl(src?: string | null): string {
  let current = src?.trim() ?? "";
  if (!current) return "";
  for (let i = 0; i < 6; i += 1) {
    const nested = decodeNestedTarget(current);
    if (!nested || nested === current) break;
    current = nested.trim();
  }
  return current;
}

const PUBLIC_SAME_ORIGIN =
  /^\/(?:images|img|icon|icons|favicon|apple-touch|bb\.png|offline)/i;

export function toPwaMediaUrl(src?: string | null): string {
  const trimmed = src?.trim() ?? "";
  if (!trimmed) return "";
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return trimmed;

  const unwrapped = unwrapMediaUrl(trimmed);
  if (!unwrapped) return "";
  if (unwrapped.startsWith("data:") || unwrapped.startsWith("blob:")) return unwrapped;

  if (unwrapped.startsWith("/") && !unwrapped.startsWith("//")) {
    if (unwrapped.startsWith("/api/pwa-media")) {
      const inner = unwrapMediaUrl(unwrapped);
      if (/^https?:\/\//i.test(inner)) {
        return `/api/pwa-media?url=${encodeURIComponent(inner)}`;
      }
      return unwrapped;
    }
    if (PUBLIC_SAME_ORIGIN.test(unwrapped)) return unwrapped;
    return unwrapped;
  }

  if (!/^https?:\/\//i.test(unwrapped)) return unwrapped;

  try {
    const remote = new URL(unwrapped);
    if (typeof window !== "undefined" && remote.origin === window.location.origin) {
      return unwrapped;
    }
  } catch {
    return unwrapped;
  }

  return `/api/pwa-media?url=${encodeURIComponent(unwrapped)}`;
}
