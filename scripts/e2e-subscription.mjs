// Pengecekan langganan SSB di Chrome headless dengan API tiruan; tidak ada request yang keluar ke server.
// Jalankan `npm run dev` dulu, lalu `npm run e2e:subscription`.
// Opsi env: BASE_URL, CHROME_PATH, SHOTS_DIR.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const SHOTS = process.env.SHOTS_DIR || path.join(tmpdir(), "lts-e2e-subscription");
const PORT = 9336;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
mkdirSync(SHOTS, { recursive: true });

const BASIC = ["students", "personnel", "training", "student_billing", "competition", "announcement"];
const ALL = [...BASIC, "personnel_attendance", "achievement", "advanced_finance", "public_content", "marketplace", "tournament", "health"];
const subscription = (over = {}) => ({
  managed: true, state: "active", locked: false, days_left: 20, active_until: "2026-12-31", features: BASIC, ...over,
});
const UNMANAGED = subscription({ managed: false, state: "unmanaged", days_left: null, active_until: null, features: ALL });
const BASIC_SUB = subscription({ state: "expiring", days_left: 5, active_until: "2026-12-16" });
const LOCKED = subscription({ state: "locked", locked: true, days_left: 0, active_until: "2026-12-10" });

const STUDENT = { id: "u1", name: "Siswa Contoh", email: "siswa@example.test", role: "student", active_actor: "student", roles: ["siswa"] };
const COACH = { id: "u2", name: "Pelatih Contoh", email: "pelatih@example.test", role: "teacher", active_actor: "coach", roles: ["pelatih"] };
const ADMIN = { id: "u3", name: "Admin Contoh", email: "admin@example.test", role: "admin", active_actor: "employee", roles: ["admin"] };

const ok = (data) => [200, { success: true, message: "Berhasil", data, meta: null }];
const refuse = (error_code) => [403, { success: false, message: "Ditolak", error_code, errors: null }];

const bill = {
  id: "bill-1", invoice_number: "INV/2026/12/001", title: { id: "SPP Desember 2026", en: "Tuition" },
  original_amount: 150000, discount_amount: 0, amount_due: 150000, total_paid: 0, outstanding_amount: 150000,
  issued_at: "2026-12-01T00:00:00+00:00", due_date: "2026-12-20", status: "Terbit", status_code: "issued",
  payment_status: "not_started", payment_attempt_status: null, virtual_account: null,
  bill_type: { name: "SPP Bulanan" }, student: { id: "s1", name: "Siswa Contoh" },
};

/** Server tiruan: `state.subscription` adalah keadaan di server, `state.deny` memaksa satu 403. */
function respond(state, method, pathname) {
  const p = pathname.replace(/^\/api(\/v1)?/, "");
  if (state.deny && p.startsWith(state.deny.path)) {
    state.subscription = state.deny.then;
    return refuse(state.deny.code);
  }
  const session = { user: state.user, roles: state.user.roles, active_actor: state.user.active_actor, profiles: {}, subscription: state.subscription };
  if (p === "/auth/login") return ok({ ...session, token: "mock-token" });
  if (p === "/auth/me" || p === "/pwa/me") return ok(session);
  if (p === "/pwa/admin-contacts") return ok([{ name: "Admin Akademi", number: "081200000000" }]);
  if (p === "/pwa/ssb-profile") return ok({ name: "Akademi Contoh", image: null });
  if (p === "/pwa/notifications/unread-count") return ok({ unread_count: 1 });
  if (p === "/pwa/notifications") {
    return ok([{ id: "n1", type: "subscription_reminder", title: "Tagihan langganan", body: "Buka menu Paket di dashboard web.", data: { type: "subscription_reminder", invoice_id: "inv-1", due_on: "2026-12-16" }, read_at: null, created_at: "2026-12-11T01:00:00+00:00" }]);
  }
  if (p === "/pwa/student/bills") return ok([bill]);
  if (p === "/pwa/student/bills/summary") return ok({ outstanding_amount: 150000, unpaid_count: 1 });
  if (p === "/pwa/student/bills/bill-1") return ok({ ...bill, payments: [], payment_attempts: [] });
  if (p === "/pwa/student/bills/bill-1/payment-quote") {
    return ok({ bill_id: "bill-1", currency: "IDR", outstanding_amount: 150000, principal_amount: 150000, payer_fee_amount: 1057, total_amount: 151057,
      qris: { name: "QRIS", merchant_name: "PT Contoh", image_url: "/images/merchandise/qris-static.svg", instructions: null } });
  }
  if (p === "/pwa/student/bills/bill-1/payment-proofs") {
    if (method === "POST") {
      state.proofs = [{ id: "proof-1", bill_id: "bill-1", status: "pending", principal_amount: 150000, payer_fee_amount: 1057, total_amount: 151057,
        paid_at: "2026-12-11T03:12:00+00:00", reference: null, rejection_reason: null, submitted_at: "2026-12-11T03:13:00+00:00", reviewed_at: null }];
      return [201, { success: true, message: "Terkirim", data: state.proofs[0], meta: null }];
    }
    return ok(state.proofs);
  }
  return ok([]);
}

function connect(url) {
  const ws = new WebSocket(url);
  const waiting = new Map();
  const handlers = [];
  let id = 0;
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id) waiting.get(message.id)?.(message.result);
    else handlers.forEach((handle) => handle(message));
  };
  return new Promise((resolve) => {
    ws.onopen = () => resolve({
      send: (method, params = {}) => new Promise((done) => {
        waiting.set(++id, done);
        ws.send(JSON.stringify({ id, method, params }));
      }),
      on: (handle) => handlers.push(handle),
      close: () => ws.close(),
    });
  });
}

let failures = 0;
const check = (label, passed) => {
  if (!passed) failures += 1;
  console.log(passed ? "  OK   " : "  GAGAL", label);
};

/** Satu skenario = satu browser context baru (localStorage bersih). */
async function scenario(browser, title, state, run) {
  console.log(title);
  state.proofs ??= [];
  const requests = [];
  const errors = [];
  const { browserContextId } = await browser.send("Target.createBrowserContext");
  const { targetId } = await browser.send("Target.createTarget", { url: "about:blank", browserContextId });
  const page = await connect(`ws://127.0.0.1:${PORT}/devtools/page/${targetId}`);

  page.on((message) => {
    if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.exception?.description?.slice(0, 300));
    if (message.method !== "Fetch.requestPaused") return;
    const { requestId, request } = message.params;
    const url = new URL(request.url);
    if (url.hostname !== new URL(BASE).hostname) return void page.send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" });
    if (!url.pathname.startsWith("/api/")) return void page.send("Fetch.continueRequest", { requestId });
    requests.push(`${request.method} ${url.pathname}`);
    const [code, body] = respond(state, request.method, url.pathname);
    page.send("Fetch.fulfillRequest", {
      requestId, responseCode: code,
      responseHeaders: [{ name: "Content-Type", value: "application/json" }],
      body: Buffer.from(JSON.stringify(body)).toString("base64"),
    });
  });

  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("DOM.enable");
  await page.send("Network.enable");
  await page.send("Network.setBypassServiceWorker", { bypass: true });
  await page.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
  await page.send("Emulation.setDeviceMetricsOverride", { width: 420, height: 860, deviceScaleFactor: 1, mobile: false });

  if (state.stored) {
    const persisted = JSON.stringify({ state: { user: state.stored, isAuthenticated: true }, version: 0 });
    await page.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `if (!sessionStorage.getItem("seeded")) {
        sessionStorage.setItem("seeded", "1");
        localStorage.setItem("bb.access_token", "mock-token");
        localStorage.setItem("pwa-user-storage", ${JSON.stringify(persisted)});
      }`,
    });
  }

  const evaluate = async (expression) =>
    (await page.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;
  const text = async () => ((await evaluate("document.body.innerText")) || "").toLowerCase();
  const api = {
    requests,
    state,
    evaluate,
    text,
    page,
    go: (url) => page.send("Page.navigate", { url: BASE + url }),
    path: () => evaluate("location.pathname"),
    has: async (needle) => (await text()).includes(needle.toLowerCase()),
    waitFor: async (needle, ms = 60000) => {
      for (let t = 0; t < ms; t += 500) {
        if ((await text()).includes(needle.toLowerCase())) return true;
        await sleep(500);
      }
      return false;
    },
    waitForPath: async (expected, ms = 60000) => {
      for (let t = 0; t < ms; t += 500) {
        if ((await evaluate("location.pathname")) === expected) return true;
        await sleep(500);
      }
      return false;
    },
    click: (label) => evaluate(`(() => { const b = [...document.querySelectorAll("button, a")].find(x => x.innerText.toLowerCase().includes(${JSON.stringify(label.toLowerCase())}) && !x.closest("[inert]")); if (!b) return false; b.click(); return true; })()`),
    called: (pattern) => requests.filter((request) => pattern.test(request)),
    shot: async (name) => {
      await sleep(2500); // popup pasang aplikasi muncul belakangan
      await api.click("Nanti saja");
      await sleep(1500);
      const { data } = await page.send("Page.captureScreenshot", { format: "png" });
      writeFileSync(path.join(SHOTS, `${name}.png`), Buffer.from(data, "base64"));
    },
  };

  try {
    await run(api);
    check(`tanpa exception di halaman ${errors.length ? errors.join(" | ") : ""}`, errors.length === 0);
  } catch (error) {
    check(`skenario selesai (${error.message})`, false);
  } finally {
    page.close();
    await browser.send("Target.disposeBrowserContext", { browserContextId });
  }
}

const LOCKED_STUDENT_FORBIDDEN = /\/pwa\/(student\/(sessions|attendance|team|documents|leaves)|announcements|home\/banners|marketplace)/;
const NOT_IN_BASIC = /\/pwa\/(home\/banners|marketplace|student\/(leaves|reports|achievements|tournaments|injuries))/;

const profile = mkdtempSync(path.join(tmpdir(), "lts-chrome-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "about:blank"]);

try {
  let version;
  for (let i = 0; i < 40 && !version; i++) {
    await sleep(500);
    version = await fetch(`http://127.0.0.1:${PORT}/json/version`).then((r) => r.json()).catch(() => null);
  }
  const browser = await connect(version.webSocketDebuggerUrl);

  await scenario(browser, "1. SSB tanpa langganan (siswa)", { user: STUDENT, stored: { ...STUDENT, subscription: UNMANAGED }, subscription: UNMANAGED }, async (t) => {
    await t.go("/siswa/dashboard");
    check("beranda tampil", await t.waitFor("merchandise", 180000));
    for (const label of ["izin", "raport", "prestasi", "spp", "absensi"]) check(`menu ${label} ada`, await t.has(label));
    check("banner beranda dipanggil", t.called(/home\/banners/).length > 0);
    await t.shot("1-tanpa-langganan");
  });

  await scenario(browser, "2. SSB aktif paket Basic (siswa)", { user: STUDENT, stored: { ...STUDENT, subscription: BASIC_SUB }, subscription: BASIC_SUB }, async (t) => {
    await t.go("/siswa/dashboard");
    check("beranda tampil", await t.waitFor("lainnya", 180000));
    for (const label of ["merchandise", "izin", "raport", "prestasi"]) check(`menu ${label} tersembunyi`, !(await t.has(label)));
    for (const label of ["absensi", "spp", "kelas"]) check(`menu ${label} ada`, await t.has(label));
    check("tidak ada pemberitahuan masa aktif", !(await t.has("masa aktif")));
    await t.shot("2-basic");
    await t.go("/siswa/lainnya");
    check("menu Tim ada, Cidera tidak", (await t.waitFor("chat admin")) && !(await t.has("cidera")));
    await t.go("/siswa/merchandise");
    check("URL toko diarahkan ke beranda", await t.waitForPath("/siswa/dashboard"));
    await sleep(3000);
    const wrong = t.called(NOT_IN_BASIC);
    check(`tidak ada endpoint di luar paket yang dipanggil ${wrong.join(", ")}`, wrong.length === 0);
  });

  await scenario(browser, "3. Siswa pada SSB terkunci", { user: STUDENT, stored: { ...STUDENT, subscription: LOCKED }, subscription: LOCKED }, async (t) => {
    await t.go("/siswa/dashboard");
    check("keterangan dinonaktifkan", await t.waitFor("sedang dinonaktifkan", 180000));
    check("tagihan dan kontak admin ada", (await t.waitFor("admin akademi")) && (await t.has("spp")));
    const disabled = (await t.evaluate(`[...document.querySelectorAll("button:disabled")].map((b) => b.innerText.trim().toLowerCase())`)) ?? [];
    for (const label of ["absensi", "kelas", "lainnya"]) check(`menu ${label} terkunci`, disabled.includes(label));
    check("menu spp tidak terkunci", !disabled.includes("spp"));
    check("menu di luar paket tersembunyi", !(await t.has("merchandise")));
    await t.shot("3-siswa-terkunci");
    await t.go("/siswa/jadwal");
    check("URL jadwal diarahkan ke beranda", await t.waitForPath("/siswa/dashboard"));
    await t.go("/siswa/dashboard/akun");
    check("profil terbuka", await t.waitFor("siswa contoh"));
    await sleep(3000);
    check("tetap terkunci setelah /auth/me", (await t.evaluate(`JSON.parse(localStorage.getItem("pwa-user-storage")).state.user.subscription.locked`)) === true);

    await t.go("/siswa/pembayaran");
    check("tagihan tampil", await t.waitFor("spp desember 2026"));
    await t.click("SPP Desember 2026");
    check("pilih metode", await t.waitFor("lanjut ke pembayaran qris"));
    await t.click("Lanjut ke pembayaran QRIS");
    check("QRIS tampil", await t.waitFor("151.057"));
    const file = path.join(profile, "bukti.png");
    writeFileSync(file, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"));
    const { root } = await t.page.send("DOM.getDocument", { depth: -1, pierce: true });
    const { nodeId } = await t.page.send("DOM.querySelector", { nodeId: root.nodeId, selector: "input[type=file]" });
    await t.page.send("DOM.setFileInputFiles", { files: [file], nodeId });
    await sleep(1000);
    await t.click("Kirim bukti pembayaran");
    check("bukti terkirim, menunggu verifikasi", await t.waitFor("menunggu verifikasi"));
    const wrong = t.called(LOCKED_STUDENT_FORBIDDEN);
    check(`tidak ada endpoint terkunci yang dipanggil ${wrong.join(", ")}`, wrong.length === 0);
  });

  await scenario(browser, "4. Pelatih pada SSB terkunci (lewat form login)", { user: COACH, subscription: LOCKED }, async (t) => {
    await t.go("/");
    check("halaman awal", await t.waitFor("log in", 180000));
    await sleep(1500);
    await t.click("Log In");
    check("form login", await t.waitFor("masuk sekarang"));
    const fill = (selector, value) => t.evaluate(`(() => { const i = document.querySelector(${JSON.stringify(selector)}); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, ${JSON.stringify(value)}); i.dispatchEvent(new Event("input", { bubbles: true })); })()`);
    await sleep(1500);
    await fill("input:not([type=password])", "pelatih@example.test");
    await fill("input[type=password]", "password");
    await t.click("Masuk sekarang");
    check("layar terkunci", await t.waitFor("sedang dinonaktifkan", 180000));
    check("kontak admin", await t.waitFor("admin akademi"));
    check("tombol coba lagi dan keluar", (await t.has("coba lagi")) && (await t.has("keluar")));
    await sleep(3000);
    const wrong = t.called(/\/pwa\/(coach|employee|notifications|announcements|home)/);
    check(`tidak ada endpoint pelatih yang dipanggil ${wrong.join(", ")}`, wrong.length === 0);
    await t.shot("4-pelatih-terkunci");

    t.state.subscription = UNMANAGED;
    await t.click("Coba lagi");
    check("setelah dibayar, beranda terbuka tanpa login ulang", await t.waitFor("quick actions", 180000));
    await t.shot("4b-setelah-dibayar");
  });

  const locksUnderfoot = {
    user: STUDENT, stored: { ...STUDENT, subscription: UNMANAGED }, subscription: UNMANAGED,
    deny: { path: "/pwa/student/sessions", code: "SUBSCRIPTION_LOCKED", then: LOCKED },
  };
  await scenario(browser, "5. 403 SUBSCRIPTION_LOCKED dari server", locksUnderfoot, async (t) => {
    await t.go("/siswa/dashboard");
    check("pindah ke tampilan terkunci", await t.waitFor("sedang dinonaktifkan", 180000));
    check("tidak logout", (await t.path()) === "/siswa/dashboard" && (await t.evaluate(`localStorage.getItem("bb.access_token")`)) === "mock-token");
    check("tidak tampil sebagai error server", !(await t.has("gangguan pada sistem")));
  });

  const planShrinks = {
    user: STUDENT, stored: { ...STUDENT, subscription: UNMANAGED }, subscription: UNMANAGED,
    deny: { path: "/pwa/marketplace", code: "FEATURE_NOT_IN_PLAN", then: subscription() },
  };
  await scenario(browser, "6. 403 FEATURE_NOT_IN_PLAN dari server", planShrinks, async (t) => {
    await t.go("/siswa/merchandise");
    check("diarahkan ke beranda", await t.waitForPath("/siswa/dashboard", 180000));
    check("menu toko disembunyikan", (await t.waitFor("lainnya")) && !(await t.has("merchandise")));
    check("tidak logout", (await t.evaluate(`localStorage.getItem("bb.access_token")`)) === "mock-token");
  });

  await scenario(browser, "7. Notifikasi subscription_reminder (admin)", { user: ADMIN, stored: { ...ADMIN, subscription: BASIC_SUB }, subscription: BASIC_SUB }, async (t) => {
    await t.go("/pelatih/notifikasi");
    check("isi notifikasi tampil", await t.waitFor("buka menu paket di dashboard web", 180000));
    await t.click("Tagihan langganan");
    await sleep(2500);
    check("diklik tetap di halaman notifikasi", (await t.path()) === "/pelatih/notifikasi");
  });

  browser.close();
} finally {
  chrome.kill();
  await sleep(1000);
  rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
}

console.log(failures ? `\n${failures} pengecekan GAGAL` : "\nSemua pengecekan lolos", `(screenshot: ${SHOTS})`);
process.exit(failures ? 1 : 0);
