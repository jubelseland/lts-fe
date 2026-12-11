/**
 * Aturan langganan SSB, mengikuti docs/02-contract/PWA_SUBSCRIPTION_CONTRACT.md di backend.
 * Sengaja tanpa import agar bisa diuji langsung dengan `npm run test:subscription`.
 */

export interface Subscription {
  managed: boolean;
  state: string;
  locked: boolean;
  days_left: number | null;
  active_until: string | null;
  features: string[];
}

export type Feature =
  | "training"
  | "student_billing"
  | "announcement"
  | "personnel_attendance"
  | "achievement"
  | "public_content"
  | "marketplace"
  | "tournament"
  | "health";

export type SubscriptionErrorCode = "SUBSCRIPTION_LOCKED" | "FEATURE_NOT_IN_PLAN";

export interface Viewer {
  /** Punya peran siswa: tetap bisa membuka profil, notifikasi, dan tagihan saat terkunci. */
  isStudent: boolean;
  /** Official/admin: absennya harian, bukan per sesi seperti pelatih. */
  isOfficial: boolean;
}

export type PageAccess = "ok" | "student-home" | "locked-screen" | "hidden";

export function parseSubscription(value: unknown): Subscription | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (typeof record.locked !== "boolean" || !Array.isArray(record.features)) return null;

  return {
    managed: record.managed !== false,
    state: typeof record.state === "string" ? record.state : "active",
    locked: record.locked,
    days_left: typeof record.days_left === "number" ? record.days_left : null,
    active_until: typeof record.active_until === "string" ? record.active_until : null,
    features: record.features.filter((item): item is string => typeof item === "string"),
  };
}

export function isLocked(subscription: Subscription | null | undefined) {
  return subscription?.locked === true;
}

export function hasFeature(subscription: Subscription | null | undefined, feature: Feature) {
  if (!subscription || !subscription.managed) return true;
  return subscription.features.includes(feature);
}

export function renewalNotice(subscription: Subscription | null | undefined) {
  if (!subscription || subscription.locked) return null;
  const { state } = subscription;
  return state === "expiring" || state === "grace" ? state : null;
}

export function viewerFromUser(
  user: { role?: string; roles?: string[]; active_actor?: string } | null | undefined,
): Viewer {
  if (!user) return { isStudent: true, isOfficial: false };
  const { role, active_actor: actor } = user;

  return {
    isStudent:
      role === "student" ||
      role === "siswa" ||
      Boolean(user.roles?.some((name) => /siswa|student|pemain/i.test(name))),
    isOfficial: actor === "employee" || (actor !== "coach" && (role === "employee" || role === "admin")),
  };
}

export function subscriptionErrorCode(status: number, body: unknown): SubscriptionErrorCode | null {
  if (status !== 403 || !body || typeof body !== "object") return null;
  const code = (body as { error_code?: unknown }).error_code;
  return code === "SUBSCRIPTION_LOCKED" || code === "FEATURE_NOT_IN_PLAN" ? code : null;
}

/** Endpoint modul (bagian 8 kontrak), path setelah /api/v1. */
const API_FEATURES: [RegExp, Feature][] = [
  [/^\/pwa\/student\/(attendance|sessions)(\/|$)/, "training"],
  [/^\/pwa\/coach\/sessions(\/|$)/, "training"],
  [/^\/pwa\/coach\/squads\/[^/]+\/attendance\/summary$/, "training"],
  [/^\/pwa\/employee\/sessions(\/|$)/, "training"],
  [/^\/pwa\/employee\/squads\/[^/]+\/students$/, "training"],
  [/^\/pwa\/student\/(bills|payment-history|payment-methods)(\/|$)/, "student_billing"],
  [/^\/pwa\/announcements(\/|$)/, "announcement"],
  [/^\/pwa\/home\/banners(\/|$)/, "public_content"],
  [/^\/pwa\/marketplace(\/|$)/, "marketplace"],
  [/^\/pwa\/student\/(achievements|reports)(\/|$)/, "achievement"],
  [/^\/pwa\/(student|coach)\/tournaments(\/|$)/, "tournament"],
  [/^\/pwa\/(student|coach|employee)\/injuries(\/|$)/, "health"],
  [/^\/pwa\/student\/leaves(\/|$)/, "personnel_attendance"],
  [/^\/pwa\/coach\/(attendance|student-leaves)(\/|$)/, "personnel_attendance"],
  [/^\/pwa\/employee\/(attendance|leaves|leave-requests|student-leaves)(\/|$)/, "personnel_attendance"],
];

const OPEN_WHEN_LOCKED = /^\/pwa\/(me|ssb-profile|admin-contacts)$|^\/pwa\/push-tokens(\/|$)/;

const OPEN_TO_LOCKED_STUDENT =
  /^\/pwa\/notifications(\/|$)|^\/pwa\/student\/(me|guardians|bills)(\/|$)|^\/pwa\/student\/(ssb-profile|payment-history|payment-methods)$/;

function apiPath(url: string) {
  const path = url.replace(/^https?:\/\/[^/]+/i, "").split(/[?#]/)[0].replace(/\/+$/, "");
  // Proxy Next untuk unduh kwitansi meneruskan ke endpoint tagihan.
  const receipt = path.match(/^\/api\/pwa-receipt\/([^/]+)$/);
  if (receipt) return `/pwa/student/bills/${receipt[1]}/receipt.pdf`;
  return path.replace(/^\/api(\/v1)?(?=\/)/, "");
}

/** Kode error yang pasti dijawab server, atau null bila request boleh dikirim. */
export function apiBlock(
  url: string,
  subscription: Subscription | null | undefined,
  viewer: Viewer,
): SubscriptionErrorCode | null {
  if (!subscription) return null;
  const path = apiPath(url);
  if (!path.startsWith("/pwa/")) return null;

  if (subscription.locked) {
    const open = OPEN_WHEN_LOCKED.test(path) || (viewer.isStudent && OPEN_TO_LOCKED_STUDENT.test(path));
    if (!open) return "SUBSCRIPTION_LOCKED";
  }

  const rule = API_FEATURES.find(([pattern]) => pattern.test(path));
  return rule && !hasFeature(subscription, rule[1]) ? "FEATURE_NOT_IN_PLAN" : null;
}

function pageFeature(pathname: string, viewer: Viewer): Feature | null {
  const [, area, section = "", child = ""] = pathname.split("/");

  if (area === "pelatih" && section === "absen-masuk") {
    if (child === "riwayat") return "personnel_attendance";
    return viewer.isOfficial ? "personnel_attendance" : "training";
  }

  const shared: Record<string, Feature> = {
    jadwal: "training",
    absensi: "training",
    izin: "personnel_attendance",
    cidera: "health",
    pengumuman: "announcement",
    banner: "public_content",
  };
  const byArea: Record<string, Record<string, Feature>> = {
    siswa: {
      "scan-qr": "training",
      raport: "achievement",
      turnamen: "tournament",
      merchandise: "marketplace",
      keranjang: "marketplace",
      pembayaran: "student_billing",
    },
    pelatih: { materi: "training" },
  };

  if (!byArea[area]) return null;
  return byArea[area][section] ?? shared[section] ?? null;
}

const LOCKED_STUDENT_PAGES = /^\/siswa\/(dashboard\/akun|notifikasi|pembayaran)(\/|$)/;

export function pageAccess(
  pathname: string,
  subscription: Subscription | null | undefined,
  viewer: Viewer,
): PageAccess {
  const path = pathname.replace(/\/+$/, "") || "/";
  const isStudentArea = path.startsWith("/siswa/");
  if (!subscription || (!isStudentArea && !path.startsWith("/pelatih/"))) return "ok";

  if (subscription.locked) {
    if (!isStudentArea || !viewer.isStudent) return "locked-screen";
    if (path === "/siswa/dashboard") return "student-home";
    if (!LOCKED_STUDENT_PAGES.test(path)) return "hidden";
  }

  const feature = pageFeature(path, viewer);
  return feature && !hasFeature(subscription, feature) ? "hidden" : "ok";
}
