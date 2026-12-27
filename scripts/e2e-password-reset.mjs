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
const wrongCode = [422, { success: false, message: "Kode verifikasi salah atau sudah kedaluwarsa. Minta kode baru bila perlu.", error_code: "VALIDATION_ERROR", errors: null }];

/** Server tiruan: `state.forgot` menentukan balasan /auth/forgot-password; kode yang benar 123456. */
function respond(state, method, pathname, body) {
  const p = pathname.replace(/^\/api(\/v1)?/, "");
  if (p === "/auth/forgot-password") return state.forgot ?? sent;
  if (p === "/auth/reset-password") {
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
    resendLabel: () => evaluate(`[...document.querySelectorAll("button")].find((b) => /resend code|sending/i.test(b.innerText))?.innerText ?? null`),
    resendDisabled: () => evaluate(`[...document.querySelectorAll("button")].find((b) => /resend code/i.test(b.innerText))?.disabled ?? null`),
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
  check("form login tampil", await t.waitFor("forgot password?"));
  await t.type("#login-identifier", EMAIL);
  await t.click("Forgot Password?");
  check("form lupa kata sandi tampil", await t.waitFor("account recovery"));
  check("email dari kolom login terisi", (await t.value("input[type=email]")) === EMAIL);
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
    await t.shot("1-minta-kode");
    await t.submit();
    check("form kode tampil", await t.waitFor("check your email"));
    check("email tujuan ditampilkan", await t.has(EMAIL));
    check("permintaan kode hanya berisi email", JSON.stringify(t.calls("/auth/forgot-password")[0]?.body) === JSON.stringify({ email: EMAIL }));
    check("kirim ulang menunggu 1 menit", (await t.resendDisabled()) === true && /resend code in 0:(59|60)|resend code in 1:00/i.test(await t.resendLabel()));

    await t.type("#reset-code", "123 456");
    check("kode tempelan jadi 6 angka", (await t.value("#reset-code")) === "123456");
    await t.type("input[placeholder='Minimum 8 characters']", "pendek1");
    await t.type("input[placeholder='Repeat new password']", "pendek1");
    await t.submit();
    check("sandi pendek ditolak di klien", await t.waitFor("minimal 8 karakter", 5000));
    check("sandi pendek tidak dikirim", t.calls("/auth/reset-password").length === 0);

    await t.type("#reset-code", "111111");
    await t.type("input[placeholder='Minimum 8 characters']", "rahasia123");
    await t.type("input[placeholder='Repeat new password']", "rahasia123");
    await t.shot("2-isi-kode");
    await t.submit();
    check("kode salah menampilkan pesan backend", await t.waitFor("kode verifikasi salah atau sudah kedaluwarsa", 10000));
    check("tetap di form kode", await t.has("check your email"));

    await t.type("#reset-code", "123456");
    await t.submit();
    check("kembali ke form login", await t.waitFor("login now", 10000));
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
    check("tetap bisa memasukkan kode sebelumnya", await t.has("check your email"));
    check("kirim ulang menunggu 12 menit", (await t.resendDisabled()) === true && /resend code in 1[12]:\d\d/i.test(await t.resendLabel()));
    await t.shot("3-dibatasi");
  });

  await scenario(browser, "3. Email ditolak validasi", { forgot: [422, { success: false, message: "Format email tidak valid", error_code: "VALIDATION_ERROR", errors: { email: ["Format email tidak valid"] } }] }, async (t) => {
    await openForgotPassword(t);
    await t.submit();
    check("pesan validasi tampil", await t.waitFor("format email tidak valid"));
    check("tetap di form email", (await t.has("account recovery")) && !(await t.has("check your email")));
  });
} finally {
  chrome.kill();
  await sleep(500);
  rmSync(profile, { recursive: true, force: true });
  console.log(`\nScreenshot: ${SHOTS}`);
  console.log(failures ? `${failures} pengecekan gagal` : "Semua pengecekan lulus");
  process.exit(failures ? 1 : 0);
}
