import type { AuthUser } from "@/lib/api/auth/auth.schemas";

export const PERSIST_SESSION_KEY = "bb.persist_session";

const PERSISTENT_KEYS = new Set([
  "admin",
  "coach",
  "employee",
  "office",
  "official",
  "pegawai",
  "pelatih",
  "staff",
  "superadmin",
  "teacher",
]);

function collectIdentityKeys(
  user?: Pick<AuthUser, "role" | "roles" | "active_actor"> | null,
) {
  return [user?.active_actor, user?.role, ...(user?.roles ?? [])]
    .map((value) => String(value || "").toLowerCase().trim())
    .filter(Boolean);
}

/** Staf (coach / employee / office) tidak kena idle logout. Siswa & orang tua tetap. */
export function hasPersistentPwaSession(
  user?: Pick<AuthUser, "role" | "roles" | "active_actor"> | null,
) {
  return collectIdentityKeys(user).some((key) => PERSISTENT_KEYS.has(key));
}

export function writePersistSessionFlag(
  user?: Pick<AuthUser, "role" | "roles" | "active_actor"> | null,
) {
  if (typeof window === "undefined") return;
  if (hasPersistentPwaSession(user)) {
    window.localStorage.setItem(PERSIST_SESSION_KEY, "1");
    return;
  }
  window.localStorage.removeItem(PERSIST_SESSION_KEY);
}

export function isPersistSessionFlagSet() {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(PERSIST_SESSION_KEY) === "1";
}
