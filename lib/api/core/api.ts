/* eslint-disable @typescript-eslint/no-explicit-any */
import { usePwaUserStore } from "@/store/pwa-user-store";
import { tokenStore } from "@/lib/auth/token";
import { getBrowserApiOrigin } from "@/lib/auth/config";
import { guardedFetch } from "@/lib/subscription/guard";

interface FetchOptions extends RequestInit {
  requireAuth?: boolean;
  sameOrigin?: boolean;
  silent?: boolean;
}

export async function fetchApi<T>(
  endpoint: string,
  options: FetchOptions = {},
): Promise<T> {
  const {
    requireAuth = true,
    sameOrigin = false,
    silent = false,
    ...customOptions
  } = options;
  const headers = new Headers(customOptions.headers);

  // Selalu pastikan FormData tidak memiliki header Content-Type agar browser otomatis menyematkan boundary multipart
  if (customOptions.body instanceof FormData) {
    headers.delete("Content-Type");
  } else if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  headers.set("Accept", "application/json");

  // Otomatis tempel token dari localStorage jika diperlukan
  if (requireAuth) {
    const token = tokenStore.get();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  // Otomatis tempel X-Active-Actor dari store jika belum ada
  if (!headers.has("X-Active-Actor")) {
    const user = usePwaUserStore.getState().user;
    if (user?.active_actor) {
      headers.set("X-Active-Actor", user.active_actor);
    }
  }

  const baseUrl = getBrowserApiOrigin();
  let normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;

  // Pastikan selalu menggunakan prefix /api/v1 untuk semua request ke backend
  if (!sameOrigin) {
    if (!normalizedEndpoint.startsWith("/api/v1")) {
      if (normalizedEndpoint.startsWith("/api/")) {
        normalizedEndpoint = normalizedEndpoint.replace(/^\/api/, "/api/v1");
      } else {
        normalizedEndpoint = `/api/v1${normalizedEndpoint}`;
      }
    }
  }

  const url = sameOrigin
    ? normalizedEndpoint
    : `${baseUrl}${normalizedEndpoint}`;

  let response: Response;
  try {
    response = await guardedFetch(url, {
      ...customOptions,
      headers,
    });
  } catch {
    // Named after the URL that was actually requested, so it follows each server's env.
    const host = new URL(url, globalThis.location?.origin).host;
    const apiError: any = new Error(
      `Tidak bisa terhubung ke server ${host}. Periksa koneksi internet lalu coba lagi.`,
    );
    apiError.status = 0;
    throw apiError;
  }

  // Jika sukses, kembalikan json
  if (response.ok) {
    const text = await response.text();
    if (!text.trim()) return {} as T;
    try {
      return JSON.parse(text) as T;
    } catch {
      return {} as T;
    }
  }

  // Jika gagal, tangkap pesan error
  let errorMessage = "Terjadi kesalahan pada server.";
  const statusCode = response.status;
  let errorData: any = null;
  try {
    errorData = await response.json();
    if (statusCode === 422 && !silent) {
      console.warn(`[API 422 Validation Error] ${url}:`, errorData);
    }
    if (errorData) {
      const rawErrors = errorData.errors || errorData.data?.errors;
      if (rawErrors && typeof rawErrors === "object") {
        const msgs: string[] = [];
        Object.entries(rawErrors).forEach(([field, val]) => {
          if (Array.isArray(val)) {
            msgs.push(`${val.join(", ")}`);
          } else if (typeof val === "string") {
            msgs.push(val);
          }
        });
        if (msgs.length > 0) {
          errorMessage = msgs.join(". ");
        } else if (errorData.message) {
          errorMessage = String(errorData.message);
        }
      } else if (errorData.message) {
        errorMessage = String(errorData.message);
      } else if (errorData.error) {
        errorMessage = String(errorData.error);
      }
    }
  } catch {
    errorMessage = response.statusText || errorMessage;
  }

  // Normalisasi pesan error 429 Too Many Requests / Rate Limiting (Laravel Throttle)
  if (
    statusCode === 429 ||
    /too many (attempts|requests)/i.test(errorMessage) ||
    /throttle/i.test(errorMessage)
  ) {
    const matchSeconds = errorMessage.match(/(\d+)\s*(?:seconds?|detik|s\b)/i);
    const retryAfterHeader = response.headers.get("Retry-After");
    const seconds = matchSeconds
      ? matchSeconds[1]
      : retryAfterHeader && !isNaN(Number(retryAfterHeader))
        ? retryAfterHeader
        : null;

    if (seconds) {
      errorMessage = `Terlalu banyak percobaan. Harap tunggu ${seconds} detik sebelum mencoba kembali.`;
    } else {
      errorMessage =
        "Terlalu banyak percobaan. Harap tunggu beberapa saat sebelum mencoba kembali.";
    }
  }

  // Normalisasi pesan teknis routing Laravel (The route ... could not be found / 404)
  else if (
    statusCode === 404 ||
    /The route .+ could not be found/i.test(errorMessage) ||
    /route .+ not found/i.test(errorMessage)
  ) {
    errorMessage = "Layanan atau data yang diminta tidak ditemukan di server.";
  }

  // Normalisasi pesan teknis method HTTP Laravel (The ... method is not supported for route ... / 405)
  else if (
    statusCode === 405 ||
    /method is not supported for route/i.test(errorMessage)
  ) {
    errorMessage = "Metode permintaan tidak didukung oleh server.";
  }

  // Normalisasi pesan error 409 Conflict atau identifier mentah
  else if (statusCode === 409) {
    if (
      !errorMessage ||
      errorMessage === "Terjadi kesalahan pada server." ||
      errorMessage.startsWith("employee.") ||
      /^[0-9a-zA-Z_-]+\.[0-9a-zA-Z-]+$/.test(errorMessage)
    ) {
      errorMessage =
        "Terdapat permohonan yang bertabrakan dengan jadwal cuti yang sudah ada pada tanggal tersebut.";
    }
  } else if (
    errorMessage.startsWith("employee.") ||
    /^employee\.[0-9a-fA-F-]+$/.test(errorMessage)
  ) {
    errorMessage =
      "Terdapat permohonan yang bertabrakan dengan data cuti yang sudah ada.";
  }

  // Normalisasi error database atau exception teknis server
  else if (
    /SQLSTATE/i.test(errorMessage) ||
    /QueryException/i.test(errorMessage) ||
    /PDOException/i.test(errorMessage) ||
    /Call to a member function/i.test(errorMessage) ||
    /Undefined (variable|index|offset|array key)/i.test(errorMessage) ||
    statusCode >= 500
  ) {
    errorMessage = "Terjadi gangguan pada sistem server. Silakan coba beberapa saat lagi.";
  }

  // 401 on a public endpoint is a failed login, not an expired session.
  if (response.status === 401 && requireAuth) {
    tokenStore.clear();
    usePwaUserStore.getState().clearSession();
  }

  const apiError: any = new Error(errorMessage);
  apiError.status = statusCode;
  // Only readable cross-origin when the backend lists it in CORS `exposed_headers`.
  const retryAfter = Number(response.headers.get("Retry-After"));
  if (statusCode === 429 && Number.isFinite(retryAfter) && retryAfter > 0) {
    apiError.retryAfterSeconds = retryAfter;
  }
  apiError.data = errorData;
  apiError.errors = errorData?.errors || errorData?.data?.errors;
  throw apiError;
}
