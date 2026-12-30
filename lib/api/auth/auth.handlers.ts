/* eslint-disable @typescript-eslint/no-explicit-any */
import { isAxiosError } from "axios";
import axiosInstance from "@/lib/axios";
import { isLiveApi, resolveAvatarUrl } from "@/lib/auth/config";

function extractAvatarUrl(rawUser: any, data: any): string | null {
  const candidate =
    rawUser?.avatar_url ||
    rawUser?.photo_url ||
    rawUser?.photo ||
    rawUser?.avatar ||
    data?.avatar_url ||
    data?.photo_url ||
    data?.photo ||
    data?.profiles?.student?.photo_url ||
    data?.profiles?.student?.photo_path ||
    data?.profiles?.student?.photo ||
    data?.profiles?.coach?.photo_url ||
    data?.profiles?.coach?.photo ||
    null;

  if (!candidate) return null;
  return resolveAvatarUrl(candidate);
}
// import { mockLogin, mockLogout, mockMe } from "@/lib/auth/mock";
import {
  authUserSchema,
  loginInputSchema,
  loginResponseSchema,
  unwrapApiData,
  type AuthUser,
  type LoginInput,
  type LoginResponse,
} from "./auth.schemas";
import { tokenStore } from "@/lib/auth/token";
import { authService } from "./auth.service";
import { homePathForUser } from "@/lib/nav/role-nav";
import { parseSubscription } from "@/lib/subscription/rules";

export { homePathForUser };

interface AuthErrorDetails {
  status?: number;
  errors?: unknown;
  retryAfterSeconds?: number;
}

export class AuthError extends Error {
  status?: number;
  errors?: unknown;
  retryAfterSeconds?: number;

  constructor(message: string, details: AuthErrorDetails = {}) {
    super(message);
    this.name = "AuthError";
    this.status = details.status;
    this.errors = details.errors;
    this.retryAfterSeconds = details.retryAfterSeconds;
  }
}

import { z } from "zod";
import { isLoginThrottled } from "@/lib/auth/login-throttle";

function toAuthError(error: unknown, fallback: string) {
  if (error instanceof AuthError) return error;
  if (error instanceof z.ZodError) {
    const firstIssue = error.issues[0];
    if (firstIssue) {
      return new AuthError(
        `Data pengguna tidak valid: ${firstIssue.path.join(".")} (${firstIssue.message})`,
      );
    }
  }
  let msg = "";
  if (error instanceof Error && error.message) {
    msg = error.message;
  } else if (isAxiosError(error)) {
    const payload = error.response?.data as { message?: string } | undefined;
    msg = payload?.message || "";
  }

  const status =
    (error as any)?.status ||
    (isAxiosError(error) ? error.response?.status : null);

  if (
    status === 429 ||
    /too many (attempts|requests)/i.test(msg) ||
    /throttle/i.test(msg)
  ) {
    // Status and wait time stay on the error so the login page can count down.
    const details: AuthErrorDetails = {
      status: 429,
      errors: (error as any)?.errors,
      retryAfterSeconds: (error as any)?.retryAfterSeconds,
    };
    const matchSeconds = msg.match(/(\d+)\s*(?:seconds?|detik|s\b)/i);
    if (matchSeconds) {
      return new AuthError(
        `Terlalu banyak percobaan masuk. Harap tunggu ${matchSeconds[1]} detik sebelum mencoba kembali.`,
        details,
      );
    }
    return new AuthError(
      "Terlalu banyak percobaan masuk. Harap tunggu beberapa saat sebelum mencoba kembali.",
      details,
    );
  }

  if (msg) return new AuthError(msg);
  return new AuthError(fallback);
}

function resolveUserName(
  rawUser: any,
  data: any,
  fallbackUsername?: string,
  activeActor?: string,
): string {
  const isEmail = (val?: any) => typeof val === "string" && val.includes("@");
  const actor = String(
    activeActor || rawUser?.active_actor || data?.active_actor || "",
  ).toLowerCase();
  const isCoach =
    actor === "coach" ||
    actor === "pelatih" ||
    actor === "teacher" ||
    Boolean(rawUser?.profiles?.coach || data?.profiles?.coach);

  // Jika konteks Coach / Pelatih, UTAMAKAN nama profil coach murni (bukan employee)
  if (isCoach) {
    const coachCandidates = [
      rawUser?.profiles?.coach?.full_name,
      data?.profiles?.coach?.full_name,
      rawUser?.profiles?.coach?.name,
      data?.profiles?.coach?.name,
      rawUser?.coach?.full_name,
      data?.coach?.full_name,
      rawUser?.coach?.name,
      data?.coach?.name,
      rawUser?.profiles?.coach?.coach_name,
      data?.profiles?.coach?.coach_name,
      rawUser?.coach_name,
      data?.coach_name,
      rawUser?.profiles?.coach?.nama_lengkap,
      data?.profiles?.coach?.nama_lengkap,
      rawUser?.profiles?.coach?.nama,
      data?.profiles?.coach?.nama,
    ];

    for (const cand of coachCandidates) {
      if (cand && typeof cand === "string" && cand.trim() && !isEmail(cand)) {
        return cand.trim();
      }
    }
  }

  // Prioritas 1: Ambil full_name eksplisit (Prioritaskan coach daripada employee)
  const fullNameCandidate =
    rawUser?.profiles?.coach?.full_name ||
    data?.profiles?.coach?.full_name ||
    rawUser?.coach?.full_name ||
    data?.coach?.full_name ||
    rawUser?.full_name ||
    data?.full_name ||
    rawUser?.profiles?.employee?.full_name ||
    data?.profiles?.employee?.full_name ||
    rawUser?.employee?.full_name ||
    data?.employee?.full_name ||
    rawUser?.profiles?.student?.full_name ||
    data?.profiles?.student?.full_name ||
    rawUser?.profiles?.coach?.employee?.full_name ||
    data?.profiles?.coach?.employee?.full_name ||
    rawUser?.nama_lengkap ||
    data?.nama_lengkap;

  if (
    fullNameCandidate &&
    typeof fullNameCandidate === "string" &&
    fullNameCandidate.trim()
  ) {
    return fullNameCandidate.trim();
  }

  // Prioritas 2: Ambil name/nama yang BUKAN email
  const nameCandidate =
    data?.profiles?.coach?.name ||
    rawUser?.profiles?.coach?.name ||
    (!isEmail(rawUser?.name) ? rawUser?.name : null) ||
    (!isEmail(data?.name) ? data?.name : null) ||
    (!isEmail(rawUser?.nama) ? rawUser?.nama : null) ||
    (!isEmail(data?.nama) ? data?.nama : null) ||
    data?.profiles?.employee?.name ||
    rawUser?.profiles?.employee?.name ||
    data?.profiles?.student?.name ||
    rawUser?.profiles?.student?.name ||
    rawUser?.profiles?.coach?.employee?.name ||
    data?.profiles?.coach?.employee?.name;

  if (
    nameCandidate &&
    typeof nameCandidate === "string" &&
    nameCandidate.trim()
  ) {
    return nameCandidate.trim();
  }

  // Fallback: Jika berupa email, format menjadi nama panggilan yang bersih
  const rawFallback =
    rawUser?.name || data?.name || rawUser?.username || fallbackUsername;
  if (rawFallback && typeof rawFallback === "string") {
    if (isEmail(rawFallback)) {
      const clean = rawFallback
        .split("@")[0]
        .replace(/[-_.]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
      if (clean) return clean;
    }
    return rawFallback;
  }

  return "Pengguna";
}

function resolveUserRole(
  roles: string[],
  rawUser: any,
): "teacher" | "student" | "parent" | "admin" | "employee" | undefined {
  // 1. Cek jika active_actor diset
  const actor = String(rawUser?.active_actor || "").toLowerCase();
  if (actor === "coach" || actor === "pelatih" || actor === "teacher")
    return "teacher";
  if (actor === "employee" || actor === "admin") return "employee";
  if (actor === "student" || actor === "siswa" || actor === "pemain")
    return "student";
  if (actor === "parent" || actor === "orangtua") return "parent";

  // 2. Cek roles array - PRIORITASKAN PELATIH daripada employee
  if (roles.some((r) => /pelatih|teacher|coach/i.test(r))) return "teacher";
  if (roles.some((r) => /admin|superadmin|administrator/i.test(r)))
    return "admin";
  if (roles.some((r) => /employee|pegawai|staff/i.test(r))) return "employee";
  if (roles.some((r) => /siswa|student|pemain/i.test(r))) return "student";
  if (roles.some((r) => /parent|orangtua|wali/i.test(r))) return "parent";

  // 3. Cek rawUser.role
  if (rawUser?.role) {
    const r = String(rawUser.role).toLowerCase();
    if (r === "pelatih" || r === "teacher" || r === "coach") return "teacher";
    if (r === "admin" || r === "superadmin") return "admin";
    if (r === "employee" || r === "pegawai" || r === "staff") return "employee";
    if (r === "siswa" || r === "student" || r === "pemain") return "student";
    if (r === "parent" || r === "orangtua") return "parent";
  }

  // 4. Cek profil - Di backend setiap Coach punya profil Employee, jadi Coach HARUS dicek duluan!
  if (rawUser?.profiles?.coach) return "teacher";
  if (rawUser?.profiles?.employee) return "employee";
  if (rawUser?.profiles?.student) return "student";

  return undefined;
}

export async function loginRequest(input: LoginInput): Promise<LoginResponse> {
  const parsed = loginInputSchema.parse(input);

  try {
    let response;
    let effectiveActor = parsed.active_actor;

    try {
      response = await authService.login(parsed);
    } catch (firstErr: any) {
      // Retrying only spends more of the 5-per-minute limit: a throttled login stays throttled,
      // and a wrong password (422 VALIDATION_ERROR) is rejected before the actor is checked.
      if (
        isLoginThrottled(firstErr) ||
        firstErr?.data?.error_code === "VALIDATION_ERROR"
      ) {
        throw firstErr;
      }

      // Jika login tanpa active_actor gagal, otomatis coba coach lalu employee
      const fallbackActors: ("coach" | "employee")[] = !parsed.active_actor
        ? ["coach", "employee"]
        : parsed.active_actor === "coach"
          ? ["employee"]
          : parsed.active_actor === "employee"
            ? ["coach"]
            : [];

      for (const actor of fallbackActors) {
        try {
          response = await authService.login({
            ...parsed,
            active_actor: actor,
          });
          effectiveActor = actor;
          break;
        } catch (fallbackErr) {
          if (isLoginThrottled(fallbackErr)) throw fallbackErr;
        }
      }
      if (!response) throw firstErr;
    }

    return toLoginResponse(response, parsed.username, effectiveActor);
  } catch (error) {
    throw toAuthError(error, "Gagal masuk. Periksa identitas lalu coba lagi.");
  }
}

export function toLoginResponse(
  response: any,
  fallbackUsername?: string,
  effectiveActor?: string,
): LoginResponse {
  const data =
    response && typeof response === "object" && "data" in response
      ? (response as any).data
      : response;

  const rawUser = data?.user ?? (data?.token ? data : {}) ?? {};
  const roles: string[] = Array.isArray(data?.roles)
    ? data.roles
    : Array.isArray(rawUser?.roles)
      ? rawUser.roles
      : [];

  const serverActiveActor = data?.active_actor || rawUser?.active_actor;
  const currentActiveActor = serverActiveActor || effectiveActor;

  const mappedRole = resolveUserRole(roles, {
    ...rawUser,
    active_actor: currentActiveActor,
    profiles: data?.profiles ?? rawUser?.profiles,
  });
  const resolvedActor =
    currentActiveActor ||
    (mappedRole === "teacher" ||
    Boolean(data?.profiles?.coach || rawUser?.profiles?.coach)
      ? "coach"
      : mappedRole === "employee" || mappedRole === "admin"
        ? "employee"
        : mappedRole === "parent"
          ? "parent"
          : "student");
  const resolvedName = resolveUserName(
    rawUser,
    data,
    fallbackUsername,
    resolvedActor,
  );

  const token =
    data?.token ||
    data?.access_token ||
    (response as any)?.token ||
    (response as any)?.access_token;
  if (!token) {
    throw new AuthError(
      "Token otentikasi tidak ditemukan pada respon server.",
    );
  }

  return loginResponseSchema.parse({
    token,
    user: {
      ...rawUser,
      id: String(rawUser?.id ?? data?.id ?? "user"),
      name: resolvedName,
      email: rawUser?.email ?? data?.email ?? "",
      username: rawUser?.username ?? data?.username ?? undefined,
      avatar_url: extractAvatarUrl(rawUser, data),
      role: mappedRole,
      roles: data.roles || rawUser?.roles,
      active_actor: resolvedActor,
      profiles: data.profiles || rawUser?.profiles,
      subscription: parseSubscription(data?.subscription),
    },
  });
}

export async function meRequest(): Promise<AuthUser> {
  const token = tokenStore.get();
  if (!token) {
    throw new AuthError("Sesi tidak ditemukan.");
  }

  try {
    const response = await authService.getCurrentUser();
    const data =
      response && typeof response === "object" && "data" in response
        ? (response as any).data
        : response;

    const rawUser = data?.user ?? (data?.id ? data : {}) ?? {};
    const roles: string[] = Array.isArray(data?.roles)
      ? data.roles
      : Array.isArray(rawUser?.roles)
        ? rawUser.roles
        : [];

    const mappedRole = resolveUserRole(roles, {
      ...rawUser,
      profiles: data?.profiles ?? rawUser?.profiles,
    });
    const activeActor =
      data?.active_actor ||
      rawUser?.active_actor ||
      (mappedRole === "teacher" ||
      Boolean(data?.profiles?.coach || rawUser?.profiles?.coach)
        ? "coach"
        : undefined);
    const resolvedName = resolveUserName(rawUser, data, undefined, activeActor);

    const userPayload = {
      ...rawUser,
      id: String(rawUser?.id ?? data?.id ?? "user"),
      name: resolvedName,
      email: rawUser?.email ?? data?.email ?? "",
      username: rawUser?.username ?? data?.username ?? undefined,
      avatar_url: extractAvatarUrl(rawUser, data),
      role: mappedRole,
      roles: data.roles || rawUser?.roles,
      active_actor: data?.active_actor || rawUser?.active_actor,
      profiles: data.profiles || rawUser?.profiles,
      subscription: parseSubscription(data?.subscription),
    };

    return authUserSchema.parse(userPayload);
  } catch (error) {
    throw toAuthError(error, "Gagal memuat profil.");
  }
}

export async function logoutRequest() {
  if (!tokenStore.get()) return;
  try {
    await authService.logout();
  } catch (error) {
    console.warn(
      "Gagal melakukan logout di server",
      error instanceof Error ? error.message : error,
    );
  } finally {
    tokenStore.clear();
  }
}
