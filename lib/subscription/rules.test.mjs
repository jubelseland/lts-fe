import { test } from "node:test";
import assert from "node:assert/strict";
import {
  apiBlock,
  hasFeature,
  isLocked,
  pageAccess,
  parseSubscription,
  subscriptionErrorCode,
  viewerFromUser,
} from "./rules.ts";

const BASIC = ["students", "personnel", "training", "student_billing", "competition", "announcement"];
const ALL = [...BASIC, "personnel_attendance", "achievement", "advanced_finance", "public_content", "marketplace", "tournament", "health"];

const sub = (over = {}) => ({
  managed: true,
  state: "active",
  locked: false,
  days_left: 20,
  active_until: "2026-12-31",
  features: BASIC,
  ...over,
});
const unmanaged = sub({ managed: false, state: "unmanaged", days_left: null, active_until: null, features: ALL });
const basic = sub();
const locked = sub({ state: "locked", locked: true, days_left: 0 });

const student = { isStudent: true, isOfficial: false };
const coach = { isStudent: false, isOfficial: false };
const official = { isStudent: false, isOfficial: true };

test("a missing or malformed subscription is unrestricted", () => {
  for (const value of [null, undefined, "x", 3, [], {}]) {
    assert.equal(parseSubscription(value), null);
  }
  assert.equal(isLocked(null), false);
  assert.equal(hasFeature(null, "marketplace"), true);
  assert.equal(apiBlock("/api/v1/pwa/marketplace/products", null, student), null);
  assert.equal(pageAccess("/siswa/merchandise", null, student), "ok");
});

test("a well formed subscription is kept", () => {
  assert.deepEqual(parseSubscription(basic), basic);
});

test("an SSB without a subscription opens every module", () => {
  for (const path of ["/pwa/home/banners", "/pwa/marketplace/cart", "/pwa/student/injuries", "/pwa/student/reports"]) {
    assert.equal(apiBlock(path, unmanaged, student), null, path);
  }
  assert.equal(pageAccess("/siswa/turnamen/abc", unmanaged, student), "ok");
});

test("Basic plan refuses the modules it does not hold", () => {
  const refused = [
    "/api/v1/pwa/home/banners",
    "/api/v1/pwa/home/banners/12",
    "/api/v1/pwa/marketplace/products?page=2",
    "https://api.example.test/api/v1/pwa/student/achievements",
    "/pwa/student/reports/9/download",
    "/pwa/student/tournaments",
    "/pwa/coach/tournaments/4/teams",
    "/pwa/student/injuries",
    "/pwa/coach/injuries/1/approve",
    "/pwa/employee/injuries",
    "/pwa/student/leaves/2",
    "/pwa/coach/attendance/summary",
    "/pwa/coach/student-leaves",
    "/pwa/employee/attendance/check-in",
    "/pwa/employee/leaves/types",
    "/pwa/employee/leave-requests/3/reject",
    "/pwa/employee/student-leaves",
    "/api/pwa/employee/leaves",
  ];
  for (const path of refused) {
    assert.equal(apiBlock(path, basic, student), "FEATURE_NOT_IN_PLAN", path);
  }
});

test("Basic plan keeps its own modules and the open endpoints", () => {
  const open = [
    "/api/v1/pwa/announcements?per_page=15",
    "/pwa/student/sessions",
    "/pwa/student/attendance/summary",
    "/pwa/student/bills/7/payment-proofs",
    "/api/pwa-receipt/7",
    "/pwa/coach/sessions/5/check-in",
    "/pwa/coach/sessions/5/attendance",
    "/pwa/coach/squads/2/attendance/summary",
    "/pwa/employee/sessions/filters",
    "/pwa/employee/squads/2/students",
    "/pwa/student/documents",
    "/pwa/me",
    "/api/v1/auth/me",
  ];
  for (const path of open) {
    assert.equal(apiBlock(path, basic, student), null, path);
  }
});

test("a locked SSB leaves students their profile, notifications and bills", () => {
  const open = [
    "/api/v1/auth/logout",
    "/pwa/me",
    "/pwa/ssb-profile",
    "/pwa/admin-contacts",
    "/pwa/push-tokens/abc",
    "/pwa/notifications/unread-count",
    "/pwa/student/me/photo",
    "/pwa/student/guardians/1",
    "/pwa/student/ssb-profile",
    "/pwa/student/bills/summary",
    "/pwa/student/bills/7/payment-quote",
    "/pwa/student/payment-history",
    "/pwa/student/payment-methods",
    "/api/pwa-receipt/7",
  ];
  for (const path of open) {
    assert.equal(apiBlock(path, locked, student), null, path);
  }
  for (const path of ["/pwa/student/sessions", "/pwa/student/team", "/pwa/student/documents", "/pwa/announcements", "/pwa/home/banners"]) {
    assert.equal(apiBlock(path, locked, student), "SUBSCRIPTION_LOCKED", path);
  }
});

test("locked bills still need the billing module", () => {
  const noBilling = sub({ locked: true, state: "locked", features: ["students"] });
  assert.equal(apiBlock("/pwa/student/bills", noBilling, student), "FEATURE_NOT_IN_PLAN");
  assert.equal(pageAccess("/siswa/pembayaran", noBilling, student), "hidden");
});

test("a locked SSB closes everything else to coaches and officials", () => {
  for (const path of ["/pwa/coach/me", "/pwa/employee/me", "/pwa/notifications", "/pwa/coach/sessions", "/pwa/student/bills"]) {
    assert.equal(apiBlock(path, locked, coach), "SUBSCRIPTION_LOCKED", path);
  }
  for (const path of ["/pwa/me", "/pwa/admin-contacts", "/pwa/ssb-profile", "/pwa/push-tokens", "/api/v1/auth/logout"]) {
    assert.equal(apiBlock(path, locked, official), null, path);
  }
});

test("pages of a locked SSB: student", () => {
  assert.equal(pageAccess("/siswa/dashboard", locked, student), "student-home");
  for (const path of ["/siswa/dashboard/akun", "/siswa/notifikasi", "/siswa/pembayaran"]) {
    assert.equal(pageAccess(path, locked, student), "ok", path);
  }
  for (const path of ["/siswa/jadwal", "/siswa/tim", "/siswa/lainnya", "/siswa/chat-admin", "/siswa/profil-akademi", "/siswa/pengumuman/1"]) {
    assert.equal(pageAccess(path, locked, student), "hidden", path);
  }
});

test("pages of a locked SSB: coach and official get the lock screen", () => {
  for (const path of ["/pelatih/dashboard", "/pelatih/dashboard/akun", "/pelatih/notifikasi", "/pelatih/absen-masuk"]) {
    assert.equal(pageAccess(path, locked, coach), "locked-screen", path);
    assert.equal(pageAccess(path, locked, official), "locked-screen", path);
  }
  assert.equal(pageAccess("/", locked, coach), "ok");
  assert.equal(pageAccess("/offline", locked, coach), "ok");
});

test("pages outside the Basic plan are hidden", () => {
  for (const path of ["/siswa/izin", "/siswa/raport/3", "/siswa/turnamen", "/siswa/cidera/riwayat", "/siswa/merchandise/1", "/siswa/keranjang", "/siswa/banner/2"]) {
    assert.equal(pageAccess(path, basic, student), "hidden", path);
  }
  for (const path of ["/siswa/dashboard", "/siswa/jadwal", "/siswa/scan-qr", "/siswa/pembayaran", "/siswa/pengumuman/1", "/siswa/tim", "/siswa/lainnya"]) {
    assert.equal(pageAccess(path, basic, student), "ok", path);
  }
  for (const path of ["/pelatih/izin", "/pelatih/cidera", "/pelatih/banner/1", "/pelatih/absen-masuk/riwayat"]) {
    assert.equal(pageAccess(path, basic, coach), "hidden", path);
  }
});

test("the achievements page follows the achievement module, not the retired tournament module", () => {
  const full = sub({ features: ALL.filter((feature) => feature !== "tournament") });
  assert.equal(pageAccess("/siswa/turnamen", full, student), "ok");
  assert.equal(pageAccess("/siswa/turnamen/7", full, student), "ok");
  assert.equal(apiBlock("/api/v1/pwa/student/achievements", full, student), null);
  assert.equal(apiBlock("/api/v1/pwa/student/tournaments", full, student), "FEATURE_NOT_IN_PLAN");
});

test("check-in follows sessions for coaches and daily attendance for officials", () => {
  assert.equal(pageAccess("/pelatih/absen-masuk", basic, coach), "ok");
  assert.equal(pageAccess("/pelatih/absen-masuk/kamera", basic, coach), "ok");
  assert.equal(pageAccess("/pelatih/absen-masuk", basic, official), "hidden");
});

test("only the two subscription 403s are recognised", () => {
  assert.equal(subscriptionErrorCode(403, { error_code: "SUBSCRIPTION_LOCKED" }), "SUBSCRIPTION_LOCKED");
  assert.equal(subscriptionErrorCode(403, { error_code: "FEATURE_NOT_IN_PLAN" }), "FEATURE_NOT_IN_PLAN");
  assert.equal(subscriptionErrorCode(403, { error_code: "FORBIDDEN_ROLE" }), null);
  assert.equal(subscriptionErrorCode(500, { error_code: "SUBSCRIPTION_LOCKED" }), null);
  assert.equal(subscriptionErrorCode(403, null), null);
});

test("the viewer is read from the signed-in user", () => {
  assert.deepEqual(viewerFromUser({ role: "student", roles: ["siswa"] }), student);
  assert.deepEqual(viewerFromUser({ role: "teacher", active_actor: "coach", roles: ["pelatih"] }), coach);
  assert.deepEqual(viewerFromUser({ role: "admin", roles: ["admin"] }), official);
  assert.deepEqual(viewerFromUser({ role: "teacher", active_actor: "employee" }), official);
  assert.deepEqual(viewerFromUser({ role: "teacher", active_actor: "coach", roles: ["pelatih", "siswa"] }), { isStudent: true, isOfficial: false });
  assert.deepEqual(viewerFromUser(null), student);
});

test("a non-student landing on a student page of a locked SSB gets the lock screen", () => {
  assert.equal(pageAccess("/siswa/notifikasi", locked, official), "locked-screen");
  assert.equal(pageAccess("/siswa/dashboard", locked, coach), "locked-screen");
});
