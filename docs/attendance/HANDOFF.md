# Absensi Siswa — Handoff Kalender Live

**Terakhir diperbarui:** 19 September 2026  
**Route:** `/siswa/absensi`  
**Status:** Live API + colocated UI + swipe bulan

Handoff scan QR tetap di `docs/attendance/attendance-scan-handoff.md`. Dokumen ini menggantikan catatan lama bahwa kalender absensi masih dummy.

## Ringkasan

`/siswa/absensi` bukan lagi satu `page.tsx` gemuk + mock. Halaman ini:

1. Colocated seperti pembayaran (`page.tsx` orchestrator, `_components/`, `_utils/`).
2. Membaca kehadiran live dari endpoint siswa yang sudah ada.
3. Ganti bulan lewat panah kiri/kanan **dan** swipe horizontal (hook yang sama dengan tab pembayaran).
4. Copy ID/EN lewat `student_attendance_*`.

Crash lama `sessionTitle.trim is not a function` sudah ditutup: judul sesi dari API sering objek bilingual, bukan string.

## Alur

1. Dashboard siswa → menu Absensi → `/siswa/absensi`.
2. Banner **Presensi Scan QR** → `/siswa/scan-qr`.
3. Kartu ringkasan Hadir / Izin / Sakit / Alpa untuk bulan aktif.
4. Kalender: `<` nama bulan `>` + legend 4 status di header.
5. Tap tanggal → toast + kartu detail sesi (jika ada record).
6. Swipe di grid tanggal ganti bulan; bulan kiri/kanan ikut kelihatan saat geser, lalu snap.

Back header pakai `useSectionBack` → `/siswa/dashboard`.

## Struktur

```text
app/siswa/absensi/
├── page.tsx                              # Orchestrator tipis
├── _components/
│   ├── attendance-header.tsx             # Back + judul + badge periode
│   ├── scan-qr-banner.tsx                # CTA ke /siswa/scan-qr
│   ├── attendance-summary.tsx            # 4 kartu ringkasan
│   ├── attendance-calendar.tsx           # Header bulan + swipe window
│   └── attendance-month-slide.tsx        # Grid 7 kolom 1 bulan
└── _utils/
    ├── index.ts
    ├── types.ts                          # Record, summary, status styles
    ├── periods.ts                        # Period key, locale bulan, layout grid
    ├── attendance-map.ts                 # Unwrap API → record per tanggal
    └── use-student-attendance-page.ts    # State bulan + 3 query (prev/current/next)
```

Shared (jangan pindah ke route):

| Path | Peran |
|---|---|
| `lib/api/students/students.service.ts` | `getStudentAttendance`, `getStudentAttendanceSummary`, `scanAttendanceQr` |
| `lib/api/students/use-students.ts` | `useStudentAttendance(params, { enabled })`, summary, scan mutation |
| `lib/api/students/student-session.utils.ts` | Judul/pelatih/lokasi sesi; `readTextValue` tahan objek `{id,en}` |
| `lib/hooks/use-swipe-tabs.ts` | Gesture swipe; opt-in `data-allow-tab-swipe`, opt-out `data-no-tab-swipe` |
| `lib/i18n/dictionaries/student/absensi.ts` | Copy `student_attendance_*` (daftar di `lib/i18n/dictionaries.ts`) |

## API

```
GET /api/v1/pwa/student/attendance?month={1-12}&year={YYYY}
GET /api/v1/pwa/student/attendance/summary?month={1-12}&year={YYYY}
Auth: Bearer (requireAuth)
```

Hook halaman fetch **tiga** list: bulan aktif, bulan −1, bulan +1 (prefetch supaya swipe tidak kosong). Summary hanya bulan aktif.

Mapping record:

- List dari `data` / `records` / `attendances` (bersarang aman).
- Tanggal filter: `training_session.session_date` → `attendance_date` → `date` → `checked_at`.
- Status: `status_code` / `status` → `hadir | izin | sakit | alpa`.
- Judul sesi **selalu string** via `asText` + `resolveStudentSessionTitle`. Jangan `.trim()` langsung ke field API.
- Ringkasan: response summary dulu, fallback hitung dari list bulan itu.

Satu tanggal = satu record (yang terakhir menimpa).

## Swipe bulan — kontrak yang harus dipegang

Carousel **bukan** strip 27 bulan. Window tetap 3 slide: prev / current / next.

```
track width 300%
tiap slide 33.333% + min-w-0
transform: translate3d(calc(-33.333% + swipeOffsetXpx), 0, 0)
```

| Aturan | Alasan |
|---|---|
| `overflow-hidden` di clipper **tanpa** `px-*` | Padding di clipper bocorin kolom bulan kiri/kanan ke viewport |
| Padding seleksi di **dalam slide** (`p-1.5`) | Ring/border tanggal pinggir tidak kepotong, bulan sebelah tidak nyembul |
| Legend 4 status **di luar** track | Kalau legend ikut slide, "Alpa" / "Okt" numpuk di judul |
| Grid tanggal `data-allow-tab-swipe` | `button` default diblok swipe; tanggal harus bisa digeser |
| Panah bulan `data-no-tab-swipe` | Opt-out menang atas allow, tap panah tidak jadi swipe |
| Setelah swipe, click tanggal di-suppress | Geser tidak ikut ngeselect tanggal |
| Selected pakai `border-2 border-slate-900`, **bukan** `ring-offset` + `scale-105` | Ring luar + scale kena clip `overflow-hidden` |

`useSwipeTabs` values = `periodKeys` (`YYYY-MM`, 24 bulan ke belakang + 3 ke depan dari hari ini).

## UI yang harus dipertahankan

- Mobile PWA `bg-slate-50`, kartu kalender `rounded-[28px]`, dock bawah.
- Header: `<` nama bulan (locale `id-ID` / `en-US`) · legend titik Hadir/Izin/Sakit/Alpa `>`.
- Grid Senin–Minggu. Weekend (index ≥ 5) merah.
- Warna tanggal: hadir emerald, izin sky, sakit orange, alpa rose.
- Hari ini: border dashed sky (kalau bukan selected).
- Tanggal aktif: border solid slate di **dalam** kotak.
- Kartu detail di bawah grid: judul sesi, pelatih, jam, lokasi, catatan.

Jangan redesign aesthetic baru (hero gradient pelatih, donut, dsb.).

## i18n

Keys di `lib/i18n/dictionaries/student/absensi.ts`, prefix `student_attendance_`. Interpolasi pakai `.replace("{month}", …)` — `t()` tidak interpolate sendiri.

Nama bulan **bukan** dictionary 12 key; pakai `toLocaleDateString`.

## QA cepat

1. Login siswa → `/siswa/absensi` (jangan crash overlay `trim`).
2. Ringkasan angka ikut bulan; ganti bulan → query `month`/`year` berubah.
3. Tap **Scan** → `/siswa/scan-qr`.
4. Tap tanggal ada sesi → toast + kartu detail; judul sesi teks biasa.
5. Tap tanggal kosong → toast tidak ada jadwal.
6. Swipe di angka tanggal → bulan berikutnya masuk dari samping, **satu** grid, tidak ada kolom nyasar.
7. Selected di kolom kiri/kanan (mis. tgl 19) **tidak** kepotong.
8. Panah kiri/kanan ganti bulan; di ujung range panah disabled.
9. Ganti bahasa EN: judul Training Attendance, August/October, Present/Permit/Sick/Absent.

## Yang tidak diubah

- Scanner `/siswa/scan-qr` (handoff terpisah).
- Absensi pelatih `/pelatih/absen-masuk`.
- Dashboard siswa ringkasan kehadiran (`app/siswa/dashboard/_utils/attendance-summary.ts`).
- Kontrak path service attendance (tetap `/api/v1/pwa/student/attendance`).

## Lanjut chat berikutnya

Attach **`docs/attendance/HANDOFF.md`**.

```bash
bun dev --port=3001
```

> Prompt lanjut: Kalender absensi siswa live di `/siswa/absensi`, colocated. Jangan satukan lagi ke satu page. Swipe = window 3 bulan + `useSwipeTabs`; jangan padding di overflow clipper; selected jangan `ring-offset`. Judul sesi selalu lewat `asText`. Baca `docs/attendance/HANDOFF.md`. Scan QR: `docs/attendance/attendance-scan-handoff.md`.
