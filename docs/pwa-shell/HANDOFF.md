# PWA Shell — Fullscreen, Status Bar, Safe Area

**Tanggal:** 2026-09-20  
**Status:** FE updated after iPhone 15 PWA test (toast, banner, header pelatih). Tes ulang dari ikon homescreen + SW v7.  
**Scope:** Chrome PWA (status bar, Dynamic Island, toolbar Safari, header siswa/pelatih)  
**Bukan scope:** Push notification / FCM → **chat baru** (`docs/notifications/HANDOFF.md`)

---

## 1) Keputusan

Jangan adu `theme-color` biru vs putih. Satu meta ngecat **atas dan bawah** chrome browser. Look yang mau: konten nembus status bar (foto/header jadi background jam), icon status bar cuma overlay — pola FlutterFlow `black-translucent` + fullscreen.

| Yang salah | Yang dipakai |
|---|---|
| `theme-color: #0D47A1` → batang biru di atas foto auth | `theme-color` transparan |
| `theme-color: #fff` → batang putih di atas header biru | `apple-mobile-web-app-status-bar-style: black-translucent` |
| `display: standalone` aja | `display: fullscreen` + override `standalone` |
| CTA `bottom: 0` ketutup toolbar Safari | `--browser-chrome` + `--vv-bottom` |
| Header nempel Dynamic Island | `--safe-top` min **62px** (island iPhone 15 = 59pt) |
| Dashboard `safe-top + 2.5rem` = jenong | Dashboard cuma `+ 0.75rem` di bawah island |

Chrome DevTools **selalu** ngegambar island + toolbar Safari di atas halaman. Itu overlay palsu, bukan `env(safe-area-inset-*)`. Tes beneran = PWA dari ikon homescreen, bukan tab Safari / device mode.

---

## 2) Token CSS

`app/globals.css`

| Token | Nilai | Kegunaan |
|---|---|---|
| `--safe-top` | `max(62px, env(safe-area-inset-top, 0px))` | Island / notch. 62px wajib karena Chrome sering report `env()` = 0 |
| `--safe-bottom` | `env(safe-area-inset-bottom)` | Home indicator |
| `--vv-bottom` | JS `innerHeight - visualViewport.height - offsetTop` | Keyboard / overlap visual viewport |
| `--browser-chrome` | `5.5rem` jika `display-mode: browser` dan `max-width: 768px`; **0** di standalone/fullscreen | Toolbar Safari/Chrome yang niban konten |
| `--app-height` | `visualViewport.height` (fallback `100svh`) | Tinggi layar yang kelihatan |

Header sticky (semua `.sticky.top-0`):

```css
padding-top: calc(max(62px, env(safe-area-inset-top, 0px)) + 0.75rem) !important;
```

Jarak ekstra di atas konten header (di **atas** `--safe-top`, jangan dobel 2.5rem):

| Permukaan | Extra |
|---|---|
| Dashboard siswa **dan** pelatih | `+ 0.75rem` |
| Auth, scan QR, kamera, back turnamen | `+ 0.75rem` |
| Akun / absen / izin / cidera pelatih (header biru detail) | `+ 1rem` |
| Sticky putih (store, izin siswa, jadwal, …) | global `+ 0.75rem` |

---

## 3) File

```text
app/layout.tsx                          viewport-fit cover, theme-color transparan, black-translucent
app/manifest.ts                         display: fullscreen, display_override, theme_color #000
app/globals.css                         token + sticky top-0
app/auth/page.tsx                       CTA in-flow, pad --browser-chrome + --vv-bottom
components/pwa/visual-viewport-insets.tsx   --app-height, --vv-bottom
public/sw.js                            bbfc-pwa-v6 (network-first same-origin GET)

app/siswa/dashboard/_components/dashboard-header.tsx
app/pelatih/dashboard/_components/dashboard-header.tsx   #0D47A1, layout = siswa
app/siswa/dashboard/akun/_components/account-header.tsx
app/pelatih/dashboard/akun/_components/account-header.tsx
app/pelatih/absen-masuk/_components/absen-header.tsx
app/pelatih/absensi/_components/attendance-header.tsx
app/pelatih/izin/_components/coach-izin-header.tsx
app/pelatih/cidera/page.tsx
app/siswa/scan-qr/page.tsx
app/pelatih/absen-masuk/kamera/page.tsx
app/siswa/turnamen/page.tsx
```

Sticky lain (store, izin siswa, raport, kelas, …) ikut rule global `.sticky.top-0` — jangan tambah `pt-7` yang dikira aman; `!important` menimpa jadi `safe-top + 0.75rem`.

---

## 4) Manifest / iOS (wajib re-install)

`display` dan `theme_color` di-cache saat **Add to Home Screen**. Ubah manifest → hapus ikon BBFC, pasang ulang, buka dari ikon (bukan tab).

| Key | Nilai |
|---|---|
| `display` | `fullscreen` |
| `display_override` | `fullscreen`, `standalone` |
| `theme_color` | `#000000` (manifest); meta viewport transparan |
| `appleWebApp.statusBarStyle` | `black-translucent` |
| `viewportFit` | `cover` |
| `background_color` | `#0D47A1` (splash) |
| SW | `bbfc-pwa-v6` — kill app sekali biar SW baru |

iOS sering abaikan `fullscreen` dan pakai `standalone`. Yang bikin konten di bawah island tetap `black-translucent` + `--safe-top`.

---

## 5) Auth / Log In

Toolbar Safari **niban** layout, bukan ngecilin `svh`. Jangan `absolute bottom: 0`.

- Container: `h-[var(--app-height)]`
- CTA in-flow, `pb: safe-bottom + vv-bottom + browser-chrome + 1rem`
- Di PWA terpasang `--browser-chrome: 0` (cuma home indicator)
- Di tab HP `--browser-chrome: 5.5rem` supaya LOG IN di atas bar URL

---

## 6) Tes (isi setelah dicoba)

Device: iPhone 15 (Dynamic Island). Ideal: **PWA dari homescreen**. Device mode Chrome cuma kira-kira.

Hapus BBFC → pasang lagi → buka dari ikon.

| # | Cek | Browser tab | PWA ikon | Notes |
|---|---|---|---|---|
| 1 | Auth: foto nembus jam, **bukan** batang biru/putih | | | |
| 2 | Auth: **BINNA BANUA** di bawah island, bukan ketutup kamera | | | |
| 3 | Auth: **LOG IN** utuh di atas toolbar Safari / home indicator | | | |
| 4 | Dashboard siswa: logo/nama/avatar di bawah island, **bukan jenong** (gap kecil) | | | |
| 5 | Dashboard pelatih/official: sama #4, warna `#0D47A1` | | | |
| 6 | Store `/siswa/merchandise`: judul SSB STORE + ikon di bawah island | | | |
| 7 | Izin, jadwal, raport, kelas, cidera, akun, absen | | | |
| 8 | Turnamen: hero tetap nembus island, tombol back di bawah island | | | |
| 9 | Scan QR / kamera pelatih: top bar di bawah island | | | |
| 10 | Dock bawah + home indicator, tombol tidak ketutup | | | |
| 11 | Keyboard login: form tidak ketutup (`--vv-bottom`) | | | |
| 12 | Banner dashboard siswa/pelatih load (SW **v7**, native `<img>`, SW tidak intercept image) | | | |

Kalau PWA masih `standalone` lama: uninstall + install. Hard refresh tab **tidak** ganti `display` manifest.

---

## 7) Jangan diubah tanpa alasan

- Jangan set `theme-color` solid buat “biar match header”. Itu yang bikin batang jelek di auth.
- Jangan `padding-top: 2.5rem` **plus** `--safe-top` di dashboard (jenong).
- Jangan andalkan `env(safe-area-inset-top)` sendirian — di device mode / beberapa WebView = 0.
- Jangan kasih tau user “tap ikon kamera di address bar” (izin kamera = tap yang sama dengan `getUserMedia`).
- Jangan pakai `next/image` di carousel beranda PWA — iOS sering blank. Detail banner boleh.
- Semua file remote (gambar webp, PDF raport, dokumen, lampiran izin) lewat `toPwaMediaUrl` **sekali** → `/api/pwa-media`. Fungsi ini unwrap kalau URL sudah ter-proxy. PWA iOS ngeblok host pihak ketiga; tab Safari tidak.
- Preview PDF jangan iframe URL query (`/api/pwa-media?url=...pdf`) — Chrome sering “This page has been blocked”. Fetch blob dulu (`useRemoteBlobUrl`), iframe `blob:`.

---

## 8) Temuan tes iPhone 15 PWA (20 Sep)

| Isu | Perbaikan |
|---|---|
| Toast “Session tidak sedang aktif” ketutup island | Sonner `offset: calc(var(--safe-top) + 12px)` |
| Banner/merch “Tanpa foto”, TS `HomeBanner` merah | Import type `HomeBanner`; `toPwaMediaUrl` idempotent (jangan double-wrap R2) |
| PDF raport “This page has been blocked by Chrome” | Proxy + blob object URL; sniff `%PDF`; jangan `nosniff` di PDF |
| Header pelatih lingkaran putih (logo SSB) | Kiri = **foto user** (official & pelatih), bukan logo Binna Banua |
| Dashboard PWA “masih web”, onboarding ada blur | `statusFrost` gradient di atas header biru |

Kill app BBFC sekali supaya SW **v9** nempel.

---

## 9) Chat berikutnya

- Push notification foreground/background (bukan lanjutan shell ini)
- Tes ulang PWA setelah SW v9
