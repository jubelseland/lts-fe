# Raport Evaluasi Siswa — Handoff

**Terakhir diperbarui:** 16 September 2026  
**Status:** Live API. Daftar, filter periode, halaman detail, ringkasan kehadiran, preview, dan unduhan sudah jalan.  
**Scope:** PWA Siswa — `/siswa/raport` dan `/siswa/raport/[id]`  
**Tidak ada** halaman pelatih untuk modul ini.

---

## 1) Ringkas

Modul **Raport Evaluasi** menampilkan berkas raport yang diunggah pelatih/admin, plus ringkasan kehadiran siswa pada halaman detail.

Alur siswa:

1. Dashboard → Raport → `/siswa/raport`.
2. Halaman daftar memuat raport milik siswa yang login.
3. Kartu hero memakai profil siswa (sesi + `useStudentProfile`).
4. Tombol filter di kanan header membuka bottom sheet periode **daftar raport**. Filter ini client-side dari `training_period` di response list. Tidak ada query param ke API reports.
5. **Lihat detail** membuka halaman `/siswa/raport/[id]` (bukan sheet/modal).
6. Halaman detail: **ringkasan kehadiran di atas**, **preview raport di bawah**.
7. Dropdown di header detail memfilter ringkasan kehadiran lewat `GET .../attendance/summary?type=...`.
8. **Unduh file** di bawah preview memanggil endpoint download blob, bukan `file_path` dari list.

Tidak ada flag `REPORT_API_ENABLED`. Service langsung hit API.

Sheet detail (`report-detail-sheet.tsx`) dan `store/report-ui-store.ts` **sudah dihapus**.

---

## 2) Route & File

| Route | File | Deskripsi |
|---|---|---|
| `/siswa/raport` | `app/siswa/raport/page.tsx` | Daftar, hero, filter periode raport |
| `/siswa/raport/[id]` | `app/siswa/raport/[id]/page.tsx` | Server wrapper; `params: Promise<{ id }>` |
| Detail UI | `app/siswa/raport/[id]/report-detail-view.tsx` | Orchestrator: summary + preview + unduh |
| Entry dashboard | `app/siswa/dashboard/_components/dashboard-menu.tsx` | `dash_menu_report` → `/siswa/raport` |
| Back map | `lib/nav/section-back.ts` | `/siswa/raport` → `/siswa/dashboard` |

### Colocated UI

```text
app/siswa/raport/
├── page.tsx
├── [id]/
│   ├── page.tsx
│   └── report-detail-view.tsx
├── _components/
│   ├── report-filter-sheet.tsx        # Filter daftar (training_period)
│   ├── summary-period-dropdown.tsx    # Filter kehadiran (type)
│   ├── attendance-summary-card.tsx    # Kartu pie + legend
│   ├── gapped-donut.tsx               # SVG donut ber-gap
│   └── report-file-preview.tsx        # Preview gambar / PDF
└── _utils/
    ├── attendance-period.ts           # Enum type + query builder
    ├── attendance-chart.ts            # Adapter response → slices
    ├── report-preview.ts              # Kind, URL, merge list+detail
    └── use-count-up.ts                # Count-up persen (rAF)
```

### Domain layer (`lib/api`)

| File | Peran |
|---|---|
| `lib/api/reports/reports.schemas.ts` | Zod list/detail + `training_period`. `.passthrough()` |
| `lib/api/reports/reports.catalog.ts` | Judul, label periode, opsi filter daftar |
| `lib/api/reports/reports.service.ts` | GET list, GET detail (`cache: "no-store"`), GET download blob |
| `lib/api/reports/use-reports.ts` | Query list/detail + mutation unduh |
| `lib/api/students/students.service.ts` | `getStudentAttendanceSummary(params)` |
| `lib/api/students/use-students.ts` | `useStudentAttendanceSummary(params, { enabled })` |

Query hook **tidak** dipindah ke `_utils`. Tetap di `lib/api/`.

### i18n

`lib/i18n/dictionaries/student/raport.ts` — keys `student_raport_*` (id/en). Wiring di `dictionaries.ts` sudah ada.

`components/cards/RaportCard.tsx` **tidak dipakai**. Sisa UI tabel nilai lama. Jangan dihidupkan kecuali BE mengirim breakdown nilai.

---

## 3) Alur Siswa

### Daftar `/siswa/raport`

1. Loading: skeleton 2 kartu.
2. Error: pesan + **Coba lagi**.
3. Kosong: “Belum ada raport”.
4. Ada data: kartu per raport. Judul `Raport {nama periode}`. Subjudul bulan + tahun `end_date` (UTC).
5. Filter aktif: tombol header sky + titik amber. Count mengikuti hasil filter.
6. Filter tidak menghasilkan item: empty khusus + tombol Reset.
7. Back header ke `/siswa/dashboard`.
8. Kartu → `Link` ke `/siswa/raport/{id}`.

Hero avatar: `resolveAvatarUrl(...)`, fallback `/agim.png`. Meta: `Pemain (posisi) • KU-…` jika field profil ada.

### Detail `/siswa/raport/[id]`

Urutan section:

1. Header: back ke daftar + dropdown rentang kehadiran.
2. **Ringkasan kehadiran** (preview presensi): pie, persen count-up, legend.
3. **Preview raport**: judul periode raport, rentang tanggal, nama file, preview berkas, tombol unduh.

Jangan taruh judul raport di atas kartu kehadiran — itu yang bikin dua data tercampur.

---

## 4) Kontrak API

Auth: `Authorization: Bearer` JWT (`bb.access_token`). List/detail/summary lewat `fetchApi` `requireAuth`. Download memakai `fetch` mentah karena response blob.

```text
GET /api/v1/pwa/student/reports
GET /api/v1/pwa/student/reports/:reportId
GET /api/v1/pwa/student/reports/:reportId/download
GET /api/v1/pwa/student/attendance/summary?type={type}[&training_period_id={id}]
```

Dashboard siswa memakai summary yang sama dengan `?month=&year=`. Detail raport memakai `type`, bukan month/year.

### GET daftar / detail raport

`data` list = array. `data` detail = satu objek atau `null`. Envelope:

```json
{
  "success": true,
  "message": "Berhasil",
  "data": [],
  "meta": null
}
```

Contoh item:

```json
{
  "id": "01a08830-f6f4-7304-957e-9266aa47485f",
  "tenant_id": "01a0656d-f897-72d0-b705-073b609004e0",
  "student_id": "01a0656d-fae3-72e9-8f2d-2e2c8809d46c",
  "training_period_id": "01a06fe9-91d2-731f-a7d8-dfb11dfb9d19",
  "file_path": "https://....r2.cloudflarestorage.com/dev-ssb/students/reports/....pdf?X-Amz-Expires=600&...",
  "original_name": "contoh_rapor_ssb.pdf",
  "mime_type": null,
  "file_size": null,
  "uploaded_by": "01a0656d-fa47-71fb-9f71-c64d7346bffe",
  "created_at": "2026-09-09T22:01:45.000000Z",
  "updated_at": "2026-09-09T22:01:45.000000Z",
  "training_period": {
    "id": "01a06fe9-91d2-731f-a7d8-dfb11dfb9d19",
    "name": "Training",
    "start_date": "2026-09-05T00:00:00.000000Z",
    "end_date": "2027-01-04T00:00:00.000000Z",
    "is_active": true
  }
}
```

`file_path` adalah signed URL R2 (~600 detik). Jangan cache URL list untuk preview. Detail di-fetch `cache: "no-store"`. Preview **hanya** dari URL detail yang sudah fresh (`!isPlaceholderData`).

`mime_type` dan `file_size` boleh `null`. Preview lalu melihat ekstensi `original_name` / path.

`average_score` ada di schema, **belum ditampilkan**.

### GET download

Header: `Accept: application/pdf,image/*,application/octet-stream,*/*`.

Nama file, urutan:

1. `Content-Disposition` (`filename*` / `filename`)
2. `original_name`
3. `raport-{id}` + ekstensi dari MIME (`pdf`, `jpg`, `png`, `webp`)

401 pada download membersihkan sesi (`clearSession`). Response JSON/HTML atau blob kosong dianggap gagal.

### GET attendance summary

Query yang dikirim halaman detail:

| Dropdown | `type` | Extra |
|---|---|---|
| Bulan ini (default) | `this_month` | — |
| 2 bulan | `last_2_months` | — |
| 3 bulan | `last_3_months` | — |
| Per periode | `current_period` | `training_period_id` dari raport yang sedang dibuka |

Builder: `getAttendanceSummaryParams(type, trainingPeriodId)` di `_utils/attendance-period.ts`.

Adapter chart membaca field (dengan fallback nama):

| Dipakai UI | Key yang dicoba |
|---|---|
| Persen tengah | `attendance_percentage` (bukan `_formatted`), `percentage`, `effective_percentage` |
| Total sesi | `total_sessions`, `total`, `eligible` |
| Hadir | `present_sessions`, `present` |
| Terlambat | `late_sessions`, `late` |
| Izin | `permission_sessions`, `excused_sessions`, `excused` |
| Sakit | `sick_sessions` |
| Alpha | `alpha_sessions`, `absent` |
| Belum tercatat | `unrecorded_sessions`, atau sisa `total - recorded` |
| Label tanggal kartu | `period.from` / `period.until` (`start_date` / `end_date` sebagai cadangan) |

Kalau nama `type` di backend beda, selaraskan enum di `attendance-period.ts` saja.

---

## 5) Filter Periode Daftar

Client-side. Opsi unik dari daftar lewat `getReportPeriodOptions()`.

| Nilai | Artinya |
|---|---|
| `null` | Semua periode |
| `training_period.id` atau `training_period_id` | Raport periode itu |
| `__unassigned__` | Raport tanpa periode (hanya muncul jika ada item tanpa id) |

Urutan opsi: periode aktif dulu, lalu `start_date` terbaru. Unassigned di paling bawah.

Sheet memakai draft/apply:

- buka sheet → draft = filter yang sedang dipakai
- **Terapkan** menulis filter
- **Reset** kembali ke semua periode dan menutup sheet
- tutup tanpa Terapkan membuang draft

State filter **lokal di page** (`useState`), bukan Zustand.

Ini **bukan** filter yang sama dengan dropdown kehadiran di halaman detail.

---

## 6) Ringkasan Kehadiran (detail)

Kartu `AttendanceSummaryCard`:

- eyebrow “Ringkasan kehadiran”
- judul = rentang `period.from – period.until` dari response summary
- badge `N Total sesi`
- donut gapped SVG
- persen di tengah di-count-up (replay saat masuk halaman / ganti rentang)
- legend 3+3:

```text
Hadir | Terlambat | Izin
Sakit | Alpha | Belum tercatat
```

Warna slice:

| Status | Hex |
|---|---|
| Hadir | `#22c55e` |
| Terlambat | `#f97316` |
| Izin | `#3b82f6` |
| Sakit | `#fb7185` |
| Alpha | `#ef4444` |
| Belum tercatat | `#475569` (abu gelap, transparan ke human error belum dicatat) |
| Track kosong | `#f1f5f9` |

Donut: `strokeLinecap="round"`, gap antar slice. Sisa sesi yang belum masuk status lain dihitung sebagai **Belum tercatat**, bukan slice tanpa label.

Count-up: `_utils/use-count-up.ts` (pola sama dashboard). Hormati `prefers-reduced-motion`.

---

## 7) Preview & Download

Merge item list + GET per-ID (`mergeReportDetail`). Preview **hanya** dari URL detail fresh.

| Jenis | Deteksi | Render |
|---|---|---|
| Gambar | `mime_type` image/* atau `.jpg/.png/.webp/.gif/.svg` | `<img>` (`object-contain`) |
| PDF | `mime_type` pdf atau `.pdf` | `<iframe>` rasio A4 `aspect-210/297` |
| Lainnya | selain itu | pesan format tidak bisa di-preview |

Gambar tidak lewat Next Image optimizer — URL signed dan kadaluarsa.

PDF Chrome plugin tidak bisa di-CSS. Scrollbar + bingkai plugin diatasi dengan:

- hash `#toolbar=0&navpanes=0&scrollbar=0&view=FitH`
- iframe sedikit lebih lebar, clip kiri/kanan **simetris** supaya halaman tetap center
- overlay inset putih tipis di tepi container

Jangan clip hanya ke kanan — itu yang bikin preview bergeser.

Unduh selalu lewat endpoint download, termasuk saat preview gagal. Satu CTA di bawah preview, tidak di header.

---

## 8) React Query

```ts
reportQueryKeys = {
  all: ["student-reports"],
  mine: (studentScope) => ["student-reports", "mine", studentScope],
  detail: (reportId) => ["student-reports", "detail", reportId],
}

useStudentReports(storedUser?.id)
useStudentReport(reportId)        // enabled jika ada id; placeholder dari list cache
useDownloadStudentReport()        // mutation blob
useStudentAttendanceSummary(params, { enabled: Boolean(report) })
// queryKey: ["student", "attendance-summary", params]
```

Placeholder detail boleh menampilkan judul/meta dari list, **bukan** `file_path` list untuk iframe/img.

---

## 9) Judul & Tanggal

`getReportTitle(report, lang)`:

1. `training_period.name` jika ada
2. `original_name` tanpa ekstensi
3. fallback “Raport evaluasi”
4. jika subject sudah diawali `raport`/`report`, dipakai utuh; selain itu di-prefix `Raport `

Label kartu daftar: bulan + tahun `end_date` → `start_date` → `created_at` (UTC).  
Label preview raport: rentang `training_period.start_date – end_date`.  
Label kartu kehadiran: `period.from – period.until` dari summary, **bukan** tanggal raport.

---

## 10) Yang Sudah Aman

- Live list + detail page + download tanpa mock.
- Filter daftar dari nested `training_period`.
- Detail adalah halaman, bukan sheet.
- Ringkasan kehadiran di atas, preview raport di bawah.
- Pie gapped + legend 3+3 termasuk Belum tercatat.
- Count-up persen.
- Dropdown `type` kehadiran; `current_period` kirim `training_period_id` raport.
- Preview gambar dan PDF; format lain tetap bisa diunduh.
- Signed URL list tidak dipakai untuk preview.
- Empty, error, empty-filter, retry.
- i18n id/en.
- Schema `.passthrough()` — field extra Laravel tidak merusak parse.
- 401 download logout.

---

## 11) Yang Belum / TODO

- Tidak ada halaman pelatih (unggah/kelola raport) di PWA ini.
- `average_score` belum di UI.
- Filter daftar raport hanya di klien. Pagination BE akan butuh filter server-side.
- Enum `type` (`this_month`, `last_2_months`, `last_3_months`, `current_period`) diselaraskan dari kontrak PWA; kalau BE beda, ganti di `attendance-period.ts`.
- `RaportCard` tabel nilai masih di repo, unused.
- Key i18n `student_raport_academic_year`, `student_raport_file_title`, `student_raport_detail_refreshing` saat ini tidak terpakai di UI detail.
- Signed URL ~600s: biarkan GET detail; jangan simpan `file_path` lama.
- QA: siswa tanpa raport (`data: []`); `mime_type: null`; PDF vs JPG; periode `is_active: false`; dropdown Per periode vs Bulan ini beda rentang/angka.

---

## 12) QA Minimum

```bash
bun dev
# NEXT_PUBLIC_API_BASE_URL mengarah ke staging
```

1. Login siswa → Dashboard → Raport.
2. Pastikan GET `/api/v1/pwa/student/reports` terpanggil.
3. Hero nama/foto sesuai profil; daftar menampilkan semua item.
4. Buka filter daftar: opsi **Semua periode** + setiap `training_period.name` + rentang tanggal + badge **Aktif** jika `is_active`.
5. Terapkan satu periode → list dan count menyusut. Tombol filter biru.
6. Reset → semua item kembali.
7. Tap kartu → `/siswa/raport/{id}`. Bukan sheet.
8. Kartu kehadiran di atas; preview raport di bawah (judul raport tidak di atas pie).
9. Pie: 6 legend, Belum tercatat abu gelap di kanan Alpha. Persen count-up.
10. Dropdown header: Bulan ini / 2 bulan / 3 bulan mengubah query `type` dan angka chart.
11. **Per periode** menambah `training_period_id`; rentang tanggal kartu kehadiran harus mengikuti periode raport, bukan cuma bulan berjalan.
12. GET detail per-ID; preview PDF center tanpa scrollbar plugin / garis hitam tepi. Gambar `object-contain`.
13. **Unduh file** → blob tersimpan; toast sukses. Tidak ada tombol unduh di header.
14. Hard refresh halaman kosong (belum ada raport) dan error jaringan + retry.

---

## 13) Cara melanjutkan

1. Daftar: `app/siswa/raport/page.tsx`.
2. Detail: `app/siswa/raport/[id]/report-detail-view.tsx`.
3. UI private di `_components/`, adapter/hook private di `_utils/`.
4. API reports/attendance tetap di `lib/api/`.
5. Jangan mengembalikan sheet detail atau `report-ui-store`.
6. Jangan pakai `file_path` dari list cache untuk preview.

---

## 14) File Sentuh Sprint Ini

```text
app/siswa/raport/page.tsx
app/siswa/raport/[id]/page.tsx
app/siswa/raport/[id]/report-detail-view.tsx
app/siswa/raport/_components/attendance-summary-card.tsx
app/siswa/raport/_components/gapped-donut.tsx
app/siswa/raport/_components/report-file-preview.tsx
app/siswa/raport/_components/report-filter-sheet.tsx
app/siswa/raport/_components/summary-period-dropdown.tsx
app/siswa/raport/_utils/attendance-chart.ts
app/siswa/raport/_utils/attendance-period.ts
app/siswa/raport/_utils/report-preview.ts
app/siswa/raport/_utils/use-count-up.ts
lib/api/students/use-students.ts
lib/hooks/use-swipe-tabs.ts
lib/i18n/dictionaries/student/raport.ts
docs/merchandise/raport-handoff.md
```

Dihapus:

```text
app/siswa/raport/_components/report-detail-sheet.tsx
store/report-ui-store.ts
```

---

> Visual: mobile PWA `bg-slate-50`, hero sky `from-sky-500 to-blue-600`, kartu `rounded-[20px]` / `rounded-[28px]`. Jangan redesign. Handoff terkait: `app/siswa/dashboard/HANDOFF.md`, `docs/cidera/HANDOFF.md`, `docs/merchandise/merchandise-handoff.md`.
