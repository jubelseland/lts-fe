import { isPersistSessionFlagSet } from "@/lib/auth/session-policy";

const TOKEN_KEY = "bb.access_token";
const CLOSED_AT_KEY = "bb.session_closed_at";
export const SESSION_RESUME_MS = 5 * 60 * 1000;

let memoryToken: string | null = null;

function readStoredToken() {
  if (typeof window === "undefined") return null;
  const local = window.localStorage.getItem(TOKEN_KEY);
  if (local) return local;
  const session = window.sessionStorage.getItem(TOKEN_KEY);
  if (session) {
    window.localStorage.setItem(TOKEN_KEY, session);
    window.sessionStorage.removeItem(TOKEN_KEY);
    return session;
  }
  return null;
}

function closedTooLong() {
  if (typeof window === "undefined") return false;
  if (isPersistSessionFlagSet()) return false;
  const closedAt = Number(window.localStorage.getItem(CLOSED_AT_KEY) || 0);
  return Boolean(closedAt && Date.now() - closedAt > SESSION_RESUME_MS);
}

function resumeIfVisible() {
  if (typeof document === "undefined") return;
  if (document.visibilityState !== "visible") return;
  if (closedTooLong()) {
    tokenStore.clear();
    return;
  }
  window.localStorage.removeItem(CLOSED_AT_KEY);
}

export const tokenStore = {
  get() {
    resumeIfVisible();
    if (memoryToken) return memoryToken;
    memoryToken = readStoredToken();
    return memoryToken;
  },
  set(token: string) {
    memoryToken = token;
    if (typeof window === "undefined") return;
    window.localStorage.setItem(TOKEN_KEY, token);
    window.localStorage.removeItem(CLOSED_AT_KEY);
    window.sessionStorage.removeItem(TOKEN_KEY);
  },
  markClosed() {
    if (typeof window === "undefined") return;
    if (isPersistSessionFlagSet()) return;
    const token = memoryToken ?? readStoredToken();
    if (!token) return;
    window.localStorage.setItem(CLOSED_AT_KEY, String(Date.now()));
  },
  markOpen() {
    resumeIfVisible();
  },
  clear() {
    memoryToken = null;
    if (typeof window === "undefined") return;
    window.sessionStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(CLOSED_AT_KEY);
  },
};
