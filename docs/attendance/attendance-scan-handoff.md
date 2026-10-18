# Absensi Scan QR — Audit & Handoff

**Tanggal:** 2026-09-08  
**Status:** Scanner FE done — kamera, decode QR (cepat), izin, feedback bunyi/animasi, input manual. Siap tes E2E dengan QR sesi pelatih.  
**Scope:** PWA Siswa — Presensi kehadiran lewat scan QR

---

## 1) Ringkas

Siswa buka `/siswa/scan-qr` (dock tengah), izinkan kamera, arahkan ke QR yang ditampilkan pelatih saat sesi dibuka. FE decode QR dengan `html5-qrcode` (fps 20, BarcodeDetector jika ada), kirim `qr_token` ke API, overlay sukses + chime. QR sembarangan / token tidak valid → `422` → overlay gagal (itu benar).

PWA = browser yang sama. Add to homescreen **tidak** menambah izin kamera dan **tidak** mereset Block. Dialog izin OS hanya muncul jika origin belum pernah ditolak.

## 2) Route & File

| Route | File | Deskripsi |
|---|---|---|
| `/siswa/scan-qr` | `app/siswa/scan-qr/page.tsx` | Full-screen scanner, izin kamera, overlay hasil, input manual |
| Dock siswa | `components/layouts/mobile-dock.tsx` | Tombol tengah → `/siswa/scan-qr` |
| Sheet kaca | `components/ui/glass-bottom-sheet.tsx` | Izin kamera + input kode manual (spring in/out, drag-to-close) |
| API | `lib/api/students/students.service.ts` | `scanAttendanceQr(qrToken)` |
| Hook | `lib/api/students/use-students.ts` | `useScanAttendanceQr()` mutation + invalidate sessions/me |

Terkait tapi **bukan** bagian scan ini:

| Route | Status |
|---|---|
| `/siswa/absensi` | Live kalender + summary API — lihat `docs/attendance/HANDOFF.md` |
| `/siswa/jadwal` | Pakai `useStudentSessions` — ter-invalidate setelah scan sukses |
| `/pelatih/absensi` | Dummy lokal, **tidak generate QR** di PWA ini |

## 3) Kontrak API

```
POST /pwa/student/attendance/scan
Fallback: POST /api/v1/pwa/student/attendance/scan
Auth: Bearer bb.access_token
Body: { "qr_token": "<string>" }
```

Payload QR yang diterima FE (ambil token berurutan):

1. JSON `{"qr_token"|"token"|"code": "..."}`
2. URL `?qr_token=` / `?token=` / `?code=` atau path segment terakhir
3. String mentah

Sukses UI baca `message` + opsional `data.session.name`.  
Gagal: `err.message` dari `fetchApi` (bukan axios `response.data`).

**Dev localhost → staging:** preflight CORS ke `https://staging-ssb.jubelse.com` bisa gagal. Request kedua (fallback `/api/v1/...`) sempat `422` jika token bukan sesi presensi. Backend perlu `Access-Control-Allow-Origin` untuk origin FE (atau proxy).

## 4) Alur Kamera & Izin

PWA dan Chrome desktop **satu origin, satu izin**.

| State | Perilaku |
|---|---|
| `granted` | Buka halaman → kamera nyala langsung |
| `prompt` (belum pernah ditanya) | Sheet **Izinkan kamera** → `getUserMedia({ video: true })` di **tick yang sama dengan tap** → dialog OS/Chrome |
| `denied` / Block | Dialog tidak muncul lagi. iOS: tombol **Buka pengaturan HP** (`app-settings:`). Kembali ke app → `visibilitychange` coba start lagi jika sudah Allow |
| User tutup sheet tanpa izinkan | Kamera **mati**. Idle: Izinkan kamera / input manual |

Probe izin memakai `{ video: true }` (bukan `facingMode: environment` exact) supaya webcam laptop dan HP sama-sama dapat dialog.

Start scanner: `Html5Qrcode.getCameras()` → pilih belakang (`back|rear|environment`) atau kamera pertama → fallback `facingMode: user`. Overlay CSS `min(70vmin, 288px)` disamakan dengan `qrbox`. Video `object-cover` full screen. Overlay default library (`#qr-shaded-region`) di-hide.

## 5) Decode & Feedback

- Library: `html5-qrcode@^2.3.8` (wajib `bun add` / install — sempat ada di `package.json` tapi tidak di `node_modules`).
- Format: **QR_CODE saja** (bukan barcode 1D).
- `fps: 20` + `useBarCodeDetectorIfSupported` → baca QR cepat.
- Guard: `isScanningRef` + `processingRef` → 1 kode = 1 request (tidak nembak 20×/detik).
- Pause kamera setelah decode; audio `stopAll()` sebelum tone baru.

| Momen | Bunyi (Web Audio, tanpa mp3) | Haptic | UI |
|---|---|---|---|
| QR terdeteksi | Tick 1760 Hz ~60ms | 80ms | Pause kamera, overlay verifikasi |
| API 2xx | Chime 880 → 1320 Hz | 40-40-120ms | Sheet naik, centang `pathLength`, ring |
| API gagal | Beep sine 220 Hz ~180ms | — | Overlay gagal + pindai ulang / kode manual |

iOS: `AudioContext` di-unlock pada `pointerdown` dan saat kamera start.

## 6) Input Manual

`GlassBottomSheet` hitam-putih glossy (bukan modal tengah, bukan sky/gradient).

- Ikon keyboard header, CTA idle, dan overlay gagal → sheet yang sama.
- Submit masuk `handleProcessQr` (pipeline identik dengan hasil kamera).
- Drag down / tap overlay / Escape → tutup.

## 7) Alur Bisnis

1. Siswa login JWT → dock tengah `/siswa/scan-qr`.
2. Izin kamera (sekali per origin) → viewfinder.
3. Scan QR pelatih **atau** ketik token.
4. `useScanAttendanceQr` → `POST { qr_token }` Bearer.
5. Sukses: overlay + invalidate `["student","sessions"]` + `["student","me"]` → jadwal refresh. CTA ke `/siswa/jadwal` atau dashboard.
6. Gagal (token salah / sesi belum buka / CORS): overlay gagal, kamera tidak auto-scan ulang sampai **Pindai ulang**.

QR kemasan / tiket / kode random **harus** gagal. Bukan bug scanner.

## 8) Yang Sudah Aman (sprint 8 Sep)

- Install `html5-qrcode`, kamera live di Chrome setelah Allow.
- Frame overlay sinkron desktop/HP.
- Izin: tap langsung `getUserMedia`, kamera mati jika ditolak, copy untuk HP (bukan “klik URL”).
- Decode cepat; 1 scan 1 bunyi (tidak macet/numpuk).
- Animasi sukses + chime; gagal + beep pendek.
- Input manual `GlassBottomSheet`.
- Fallback kamera user/webcam jika tidak ada kamera belakang.

## 9) Yang Belum / TODO

- **E2E live:** QR sesi pelatih + backend terima token + CORS origin FE. PWA pelatih **belum** punya layar QR.
- CORS staging vs `localhost:3001` (dev). Production HTTPS origin harus di-allow.
- `scanAttendanceQr` throw error request pertama (CORS) meski fallback 422 — pertimbangkan throw error terakhir / satukan path `/api/v1/...` saja.
- Pelatih: generate/tampilkan QR sesi (`attendance_opened_at`) di PWA atau admin.
- QA HP: iOS Safari + Android Chrome + standalone PWA (HTTPS). Origin baru = dialog izin pertama kali.

## 10) Cara Lanjut (handoff)

```bash
# FE
NEXT_PUBLIC_API_BASE_URL=https://staging-ssb.jubelse.com
# Auth: Authorization Bearer JWT Laravel (bb.access_token)
```

Backend:

- Allow origin PWA (staging + production, bukan hanya `* ` tanpa credentials).
- Validasi `qr_token` sesi yang `attendance_opened_at` dan belum `attendance_closed_at`.
- Response sukses: `{ message, data: { session: { name } } }` (atau sesuaikan FE).

QA:

1. Reset izin kamera origin tes (Allow), bukan Block.
2. Buka `/siswa/scan-qr` → kamera nyala / sheet Izinkan → dialog OS.
3. Scan QR sesi pelatih → chime + overlay sukses + jadwal refresh.
4. Scan QR random → overlay gagal, bunyi sekali (tidak nyangkut).
5. Input manual token valid/invalid.
6. Tutup sheet izin tanpa Allow → kamera mati.

## 11) File Sentuh Sprint Ini

`app/siswa/scan-qr/page.tsx`, `components/ui/glass-bottom-sheet.tsx` (reuse), `lib/api/students/students.service.ts`, `lib/api/students/use-students.ts`, `package.json` / `bun.lock` (`html5-qrcode`).

---

> Catatan: scanner full-screen `bg-slate-950`, aksen hitam-putih glossy (sheet, CTA, overlay sukses). Jangan pakai sky/emerald gradient di flow ini. Dependensi kamera: `html5-qrcode` + `getUserMedia` di gesture tap. Secure context wajib (HTTPS atau localhost).
