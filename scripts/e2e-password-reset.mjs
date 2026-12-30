// Pengecekan lupa kata sandi dengan kode email di Chrome headless dengan API tiruan; tidak ada request yang keluar ke server.
// Jalankan `npm run dev` dulu, lalu `npm run e2e:auth`.
// Opsi env: BASE_URL, CHROME_PATH, SHOTS_DIR.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const SHOTS = process.env.SHOTS_DIR || path.join(tmpdir(), "lts-e2e-password-reset");
const PORT = 9337;
const EMAIL = "wali@example.test";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
mkdirSync(SHOTS, { recursive: true });

const sent = [200, { success: true, message: "Jika email terdaftar, kode verifikasi telah dikirim ke email tersebut", data: null, meta: null }];
const throttled = (seconds, message) => [429, { success: false, message, error_code: "RATE_LIMITED", errors: { retry_after_seconds: seconds } }];
const wrongPassword = [422, { success: false, message: "Data yang dikirim tidak valid", error_code: "VALIDATION_ERROR", errors: { login: ["Email/username atau password salah."] } }];
const loginThrottled = (seconds) => [429, { success: false, message: `Terlalu banyak percobaan. Coba lagi dalam ${seconds} detik.`, error_code: "RATE_LIMITED", errors: { retry_after_seconds: seconds } }];
const wrongCode = [422, { success: false, message: "Kode verifikasi salah atau sudah kedaluwarsa. Minta kode baru bila perlu.", error_code: "VALIDATION_ERROR", errors: null }];

/** Server tiruan: `state.forgot` / `state.reset` menimpa balasan; kode yang benar 123456. */
function respond(state, method, pathname, body) {
  const p = pathname.replace(/^\/api(\/v1)?/, "");
  if (p === "/auth/login") return state.login ?? wrongPassword;
  if (p === "/auth/forgot-password") return state.forgot ?? sent;
  if (p === "/auth/reset-password") {
    if (state.reset) return state.reset;
    return body.otp === "123456" ? [200, { success: true, message: "Password berhasil direset", data: null, meta: null }] : wrongCode;
  }
  return [401, { success: false, message: "Unauthenticated.", error_code: "UNAUTHENTICATED", errors: null }];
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
    const body = request.postData ? JSON.parse(request.postData) : {};
    requests.push({ method: request.method, path: url.pathname, body });
    const [code, payload] = respond(state, request.method, url.pathname, body);
    page.send("Fetch.fulfillRequest", {
      requestId, responseCode: code,
      responseHeaders: [{ name: "Content-Type", value: "application/json" }],
      body: Buffer.from(JSON.stringify(payload)).toString("base64"),
    });
  });

  await page.send("Page.enable");
  await page.send("Runtime.enable");
  await page.send("Network.enable");
  await page.send("Network.setBypassServiceWorker", { bypass: true });
  await page.send("Fetch.enable", { patterns: [{ urlPattern: "*" }] });
  await page.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 780, deviceScaleFactor: 1, mobile: false });

  const evaluate = async (expression) =>
    (await page.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;
  const text = async () => ((await evaluate("document.body.innerText")) || "").toLowerCase();
  const api = {
    state,
    evaluate,
    go: (url) => page.send("Page.navigate", { url: BASE + url }),
    has: async (needle) => (await text()).includes(needle.toLowerCase()),
    waitFor: async (needle, ms = 60000) => {
      for (let t = 0; t < ms; t += 500) {
        if ((await text()).includes(needle.toLowerCase())) return true;
        await sleep(500);
      }
      return false;
    },
    click: (label) => evaluate(`(() => { const b = [...document.querySelectorAll("button, a")].find(x => x.innerText.toLowerCase().includes(${JSON.stringify(label.toLowerCase())})); if (!b) return false; b.click(); return true; })()`),
    /** Mengetik lewat keyboard tiruan supaya onChange React ikut jalan. */
    type: async (selector, value) => {
      await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); el.focus(); el.select?.(); })()`);
      await page.send("Input.insertText", { text: value });
    },
    value: (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)})?.value ?? null`),
    submit: () => evaluate(`document.querySelector("form").requestSubmit()`),
    calls: (suffix) => requests.filter((request) => request.path.endsWith(suffix)),
    resendLabel: () => evaluate(`[...document.querySelectorAll("button")].find((b) => /kirim ulang|mengirim…/i.test(b.innerText))?.innerText ?? null`),
    resendDisabled: () => evaluate(`[...document.querySelectorAll("button")].find((b) => /kirim ulang/i.test(b.innerText))?.disabled ?? null`),
    /** Pesan error yang tampil di bawah kolom (role="alert"), bukan toast. */
    alert: () => evaluate(`[...document.querySelectorAll("form [role=alert]")].map((el) => el.innerText).join(" | ")`),
    /** Angka yang terlihat di kotak kode. */
    slots: () => evaluate(`(document.querySelector("#reset-code")?.previousElementSibling?.innerText ?? "").replace(/\\s/g, "")`),
    shot: async (name) => {
      await sleep(2500); // popup pasang aplikasi muncul belakangan dan menutupi form
      await api.click("Nanti saja");
      await sleep(1200);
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

/** Dari layar sambutan ke form lupa kata sandi, dengan email yang sudah diketik di kolom login. */
async function openForgotPassword(t) {
  await t.go("/");
  check("layar sambutan tampil", await t.waitFor("log in", 180000));
  await t.click("Log In");
  check("form login tampil", await t.waitFor("masuk sekarang"));
  await t.type("#login-identifier", EMAIL);
  await t.click("Lupa kata sandi?");
  check("langkah email tampil", await t.waitFor("kirim kode"));
  check("email dari kolom login terisi", (await t.value("#recovery-email")) === EMAIL);
}

const profile = mkdtempSync(path.join(tmpdir(), "lts-chrome-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "about:blank"]);

try {
  let version;
  for (let i = 0; i < 40 && !version; i++) {
    await sleep(500);
    version = await fetch(`http://127.0.0.1:${PORT}/json/version`).then((r) => r.json()).catch(() => null);
  }
  const browser = await connect(version.webSocketDebuggerUrl);

  await scenario(browser, "1. Minta kode lalu ganti kata sandi", {}, async (t) => {
    await openForgotPassword(t);
    await t.shot("1-email");
    await t.submit();
    check("langkah kode tampil", await t.waitFor("cek email kamu"));
    check("email tujuan ditampilkan", await t.has(EMAIL));
    check("permintaan kode hanya berisi email", JSON.stringify(t.calls("/auth/forgot-password")[0]?.body) === JSON.stringify({ email: EMAIL }));
    check("kirim ulang menunggu 1 menit", (await t.resendDisabled()) === true && /kirim ulang dalam (0:(59|60)|1:00)/i.test(await t.resendLabel()));
    check("kotak kode langsung aktif", (await t.evaluate("document.activeElement?.id")) === "reset-code");

    await t.submit();
    check("kode kosong ditolak di klien", /6 angka kode/i.test(await t.alert()));
    check("masih di langkah kode", await t.has("cek email kamu"));

    await t.type("#reset-code", "123 456");
    check("kode tempelan jadi 6 angka", (await t.value("#reset-code")) === "123456");
    check("6 kotak menampilkan angkanya", (await t.slots()) === "123456");
    check("pesan error hilang setelah kode diisi", (await t.alert()) === "");

    await t.type("#reset-code", "111111");
    await t.shot("2-kode");
    await t.submit();
    check("langkah kata sandi baru tampil", await t.waitFor("buat kata sandi baru", 5000));
    await t.type("#new-password", "pendek1");
    await t.type("#confirm-password", "pendek1");
    await t.submit();
    check("sandi pendek ditolak di klien", /minimal 8 karakter/i.test(await t.alert()));
    check("sandi pendek tidak dikirim", t.calls("/auth/reset-password").length === 0);

    await t.type("#new-password", "rahasia123");
    await t.type("#confirm-password", "rahasia123");
    await t.shot("3-sandi-baru");
    await t.submit();
    check("kode salah membawa kembali ke langkah kode", await t.waitFor("cek email kamu", 10000));
    check("pesan kode salah dari backend tampil di bawah kotak", /kode verifikasi salah atau sudah kedaluwarsa/i.test(await t.alert()));
    await t.shot("4-kode-salah");

    await t.type("#reset-code", "123456");
    await t.submit();
    check("kembali ke langkah kata sandi baru", await t.waitFor("buat kata sandi baru", 5000));
    check("kata sandi yang sudah diketik tidak hilang", (await t.value("#new-password")) === "rahasia123");
    await t.submit();
    check("kembali ke form login", await t.waitFor("masuk sekarang", 10000));
    check("pesan berhasil tampil", await t.has("kata sandi berhasil diubah"));
    check("email login terisi", (await t.value("#login-identifier")) === EMAIL);
    const reset = t.calls("/auth/reset-password").at(-1)?.body ?? {};
    check(
      "reset mengirim email, otp, dan sandi tanpa token",
      JSON.stringify(reset) === JSON.stringify({ email: EMAIL, otp: "123456", password: "rahasia123", password_confirmation: "rahasia123" }),
    );
  });

  await scenario(browser, "2. Permintaan kode dibatasi per jam", { forgot: throttled(720, "Terlalu banyak permintaan kode untuk email ini. Coba lagi dalam 12 menit.") }, async (t) => {
    await openForgotPassword(t);
    await t.submit();
    check("pesan batas dari backend tampil", await t.waitFor("coba lagi dalam 12 menit"));
    check("tetap bisa memasukkan kode sebelumnya", await t.has("cek email kamu"));
    check("kirim ulang menunggu 12 menit", (await t.resendDisabled()) === true && /kirim ulang dalam 1[12]:\d\d/i.test(await t.resendLabel()));
  });

  await scenario(browser, "3. Email ditolak", { forgot: [422, { success: false, message: "Format email tidak valid", error_code: "VALIDATION_ERROR", errors: { email: ["Format email tidak valid"] } }] }, async (t) => {
    await openForgotPassword(t);
    await t.type("#recovery-email", "wali@example");
    await t.submit();
    check("format email dicek di klien", /format email belum benar/i.test(await t.alert()));
    check("email salah format tidak dikirim", t.calls("/auth/forgot-password").length === 0);

    await t.type("#recovery-email", EMAIL);
    await t.submit();
    check("pesan validasi backend tampil di bawah kolom", await t.waitFor("format email tidak valid"));
    check("pesan validasi bukan toast", /format email tidak valid/i.test(await t.alert()));
    check("tetap di langkah email", (await t.has("lupa kata sandi?")) && !(await t.has("cek email kamu")));
    await t.shot("5-email-ditolak");
  });

  await scenario(browser, "4. Ganti email dan sandi ditolak backend", { reset: [422, { success: false, message: "Kata sandi terlalu umum", error_code: "VALIDATION_ERROR", errors: { password: ["Kata sandi terlalu umum"] } }] }, async (t) => {
    await openForgotPassword(t);
    await t.submit();
    check("langkah kode tampil", await t.waitFor("cek email kamu"));
    await t.click("Ubah");
    check("tombol Ubah kembali ke langkah email", await t.waitFor("kirim kode", 5000));
    check("email tetap terisi", (await t.value("#recovery-email")) === EMAIL);
    await t.submit();
    check("email yang sama lanjut tanpa minta kode lagi", (await t.waitFor("cek email kamu", 5000)) && t.calls("/auth/forgot-password").length === 1);

    await t.type("#reset-code", "123456");
    await t.submit();
    check("langkah kata sandi baru tampil", await t.waitFor("buat kata sandi baru", 5000));
    await t.type("#new-password", "rahasia123");
    await t.type("#confirm-password", "rahasia123");
    await t.submit();
    check("pesan sandi dari backend tampil", await t.waitFor("kata sandi terlalu umum", 10000));
    check("tetap di langkah kata sandi baru", (await t.has("buat kata sandi baru")) && !(await t.has("cek email kamu")));
  });

  /** Dari layar sambutan ke form login dengan identitas dan sandi terisi. */
  const openLogin = async (t) => {
    await t.go("/");
    check("layar sambutan tampil", await t.waitFor("log in", 180000));
    await t.click("Log In");
    check("form login tampil", await t.waitFor("masuk sekarang"));
    await t.type("#login-identifier", EMAIL);
    await t.type("#login-secret", "salah-sekali");
  };
  const loginButton = (t) => t.evaluate(`(() => { const b = document.querySelector("form button[type=submit]"); return b ? { label: b.innerText, disabled: b.disabled } : null; })()`);

  await scenario(browser, "L1. Sandi salah dikirim sekali, tanpa coba ulang sebagai pelatih/pegawai", {}, async (t) => {
    await openLogin(t);
    await t.submit();
    check("pesan sandi salah tampil", await t.waitFor("password salah", 10000));
    check("hanya satu request login", t.calls("/auth/login").length === 1);
  });

  await scenario(browser, "L2. Login dibatasi: hitung mundur lalu bisa masuk lagi", { login: loginThrottled(5) }, async (t) => {
    await openLogin(t);
    await t.submit();
    check("banner batas percobaan tampil", await t.waitFor("terlalu banyak percobaan masuk", 10000));
    check("hanya satu request login", t.calls("/auth/login").length === 1);
    const locked = await loginButton(t);
    check(`tombol terkunci dengan hitung mundur (${locked?.label})`, locked?.disabled === true && /coba lagi dalam 0:0[1-5]/i.test(locked?.label ?? ""));
    await t.shot("L2-terkunci");
    await t.submit();
    check("enter saat terkunci tidak mengirim request", t.calls("/auth/login").length === 1);
    check("pemberitahuan bisa masuk lagi tampil", await t.waitFor("kamu sudah bisa masuk lagi", 12000));
    const unlocked = await loginButton(t);
    check("tombol aktif lagi", unlocked?.disabled === false && /masuk sekarang/i.test(unlocked?.label ?? ""));
    await t.shot("L2-terbuka");
  });

  await scenario(browser, "L3. Hitung mundur tetap ada setelah halaman dimuat ulang", { login: loginThrottled(90) }, async (t) => {
    await openLogin(t);
    await t.submit();
    check("banner batas percobaan tampil", await t.waitFor("terlalu banyak percobaan masuk", 10000));
    await t.go("/");
    check("layar sambutan tampil lagi", await t.waitFor("log in", 60000));
    await t.click("Log In");
    check("banner masih tampil setelah muat ulang", await t.waitFor("terlalu banyak percobaan masuk", 10000));
    const locked = await loginButton(t);
    check(`menit tampil sebagai m:ss (${locked?.label})`, locked?.disabled === true && /coba lagi dalam 1:[23]\d/i.test(locked?.label ?? ""));
    await t.shot("L3-notifikasi");
    await t.evaluate(`document.querySelector('[aria-label="Tutup notifikasi"]')?.click()`);
    await sleep(600);
    check("notifikasi bisa ditutup", !(await t.has("terlalu banyak percobaan masuk")));
    check("tombol tetap terkunci setelah notifikasi ditutup", (await loginButton(t))?.disabled === true);
  });
} finally {
  chrome.kill();
  await sleep(500);
  rmSync(profile, { recursive: true, force: true });
  console.log(`\nScreenshot: ${SHOTS}`);
  console.log(failures ? `${failures} pengecekan gagal` : "Semua pengecekan lulus");
  process.exit(failures ? 1 : 0);
}
