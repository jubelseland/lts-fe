# Cidera — Technical Handoff

**Terakhir diperbarui:** 1 Oktober 2026  
**Scope:** PWA siswa dan PWA pelatih  
**Status integrasi:** siswa memakai live API (multipart + foto opsional); pelatih masih memakai mock `localStorage`

## Ringkasan

Alur siswa saat ini:

1. `/siswa/cidera` memuat semua laporan milik siswa dari API.
2. Bagian **Cedera aktif** hanya menampilkan laporan yang statusnya belum terminal.
3. Tombol **Ajukan Laporan Cedera** membuka form di halaman yang sama.
4. Form memakai dropdown kategori shadcn, DatePicker, tingkat keluhan, kronologi, dan **foto opsional**.
5. Setelah POST multipart berhasil, TanStack Query menginvalidasi seluruh query cedera dan kembali ke daftar.
6. Tombol **Lihat detail** membuka `/siswa/cidera/[id]` dan mengambil detail dari endpoint per-ID.
7. `/siswa/cidera/riwayat` memakai GET daftar yang sama dan saat ini menampilkan seluruh laporan.

Halaman pemilihan kategori berbentuk grid sudah tidak dipakai. Kategori sekarang menyatu di dalam form.

## Route

| Route | Implementasi | Sumber data |
|---|---|---|
| `/siswa/cidera` | `app/siswa/cidera/page.tsx` | GET semua laporan siswa, lalu filter laporan aktif di frontend |
| `/siswa/cidera/riwayat` | `app/siswa/cidera/riwayat/page.tsx` | GET semua laporan siswa tanpa filter status |
| `/siswa/cidera/[id]` | `app/siswa/cidera/[id]/page.tsx` | GET detail berdasarkan `injuryId` |
| `/pelatih/cidera` | `app/pelatih/cidera/page.tsx` | Mock lokal sampai endpoint pelatih siap |

## Kontrak API Siswa

```text
GET  /api/v1/pwa/student/injuries
GET  /api/v1/pwa/student/injuries/:injuryId
POST /api/v1/pwa/student/injuries

Authorization: Bearer <token>
```

### GET daftar

Endpoint daftar menjadi sumber data untuk dua halaman:

- halaman utama mengambil semua data, kemudian menyisakan laporan aktif;
- halaman riwayat mengambil semua data yang sama tanpa penyaringan.

Tidak ada endpoint riwayat khusus pada kontrak yang tersedia saat ini.

### GET detail

Contoh respons:

```json
{
  "success": true,
  "message": "Berhasil",
  "data": {
    "id": "01a0881d-af18-7364-b25e-fa2b396d6e92",
    "tenant_id": "01a0656d-f897-72d0-b705-073b609004e0",
    "student_id": "01a0656d-fae3-72e9-8f2f-2e2c8809d46c",
    "category": "Cedera bahu / tangan",
    "detail": "Kronologi atau keluhan siswa",
    "status": "Menunggu",
    "status_code": "pending",
    "reviewed_by": null,
    "reviewed_at": null,
    "review_note": null,
    "created_at": "2026-09-09T21:40:41.000000Z",
    "updated_at": "2026-09-09T21:40:41.000000Z"
  },
  "meta": null
}
```

Halaman detail menampilkan:

- kategori;
- isi `detail` sebagai kronologi/keluhan;
- **foto cedera** dari `image_url` / `image_path` (jika ada);
- status laporan;
- tanggal laporan;
- reviewer dan tanggal review jika tersedia;
- `review_note` jika sudah diisi pelatih/admin.

`image_url` direspons detail/list di-resolve lewat `getInjuryImageUrl` → `/api/pwa-media` agar aman di PWA.

### POST pengajuan

Request memakai **multipart/form-data** (bukan JSON), selaras Bruno `Ajukan Cedera`:

| Field | Wajib | Keterangan |
|---|---|---|
| `category` | ya | Nilai kategori API, contoh `Cedera kaki` |
| `detail` | ya | Kronologi / keluhan |
| `image` | **tidak** | File foto JPG/PNG/WEBP, maks. 2 MB |

Contoh field Bruno:

```text
category = Cedera kaki
detail   = Kaki terasa sakit setelah latihan.
image    = (file, opsional)
```

FE mengirim lewat `FormData` di `injuriesService.create`. Foto dikompresi dulu dengan `preparePhotoFile` bila perlu. Tanpa foto, `image` tidak di-append.

Tanggal kejadian dan tingkat keluhan tetap ditampilkan di form (state lokal) agar desain sesuai acuan; keduanya belum dikirim karena belum ada di kontrak POST.

## Aturan Status dan Riwayat

Jangan membaca properti envelope `success` sebagai status laporan:

```json
{
  "success": true
}
```

Nilai tersebut hanya berarti request API berhasil. Status laporan diambil dari:

1. `status_code` sebagai nilai mesin, misalnya `pending`;
2. `status` sebagai label dari backend, misalnya `Menunggu`.

Aturan frontend saat ini:

| Tampilan | Data yang ditampilkan |
|---|---|
| Cedera aktif | Semua status selain `recovered`, `resolved`, `sembuh`, atau `selesai` |
| Riwayat | Semua item dari GET daftar, termasuk menunggu dan selesai |

Dengan aturan tersebut, laporan `pending` dapat muncul di halaman utama dan riwayat. Ini disengaja karena riwayat berarti seluruh pengajuan, bukan hanya arsip selesai.

Jika produk nantinya menginginkan riwayat hanya berisi laporan selesai, ubah filter halaman riwayat menjadi status terminal. Tidak perlu endpoint baru selama jumlah data masih wajar. Untuk pagination atau data besar, backend sebaiknya menyediakan query status/pagination.

## Kategori Cedera

Nilai yang dikirim ke API:

```text
Cedera lutut / ACL
Cedera kaki
Cedera paha / hamstring
Cedera kepala / benturan
Cedera bahu / tangan
Cedera lainnya
```

Dropdown menggunakan `components/ui/select.tsx`, yaitu primitive shadcn berbasis `@radix-ui/react-select`. Item dibuat sebagai teks sederhana berisi emoji dan label.

## State dan Validasi

### TanStack Query

```ts
injuryQueryKeys = {
  all: ["injuries"],
  mine: (studentId) => ["injuries", "mine", studentId],
  detail: (injuryId) => ["injuries", "detail", injuryId],
  coach: ["injuries", "coach"],
}
```

Hooks siswa:

- `useStudentInjuries` untuk GET daftar;
- `useStudentInjury` untuk GET detail;
- `useCreateInjury` untuk POST dan invalidasi query cedera.

### Zustand

`store/injury-form-store.ts` menyimpan:

- tampilan `list | form`;
- kategori;
- tanggal kejadian;
- tingkat keluhan;
- kronologi;
- foto opsional (`File | null`);
- error field form.

### Zod

`lib/api/injuries/injuries.schemas.ts` memvalidasi:

- pilihan kategori;
- payload POST (`category`, `detail`, `image?`);
- file foto opsional (`injuryImageFileSchema`: JPG/PNG/WEBP ≤ 2 MB);
- respons GET daftar;
- respons GET detail;
- nilai form sebelum submit.

## File Utama

```text
app/siswa/cidera/page.tsx
app/siswa/cidera/riwayat/page.tsx
app/siswa/cidera/[id]/page.tsx
app/siswa/cidera/[id]/student-injury-detail-view.tsx
components/cards/CideraReportCard.tsx
components/ui/select.tsx
components/ui/date-picker.tsx
lib/api/injuries/injuries.catalog.ts
lib/api/injuries/injuries.schemas.ts
lib/api/injuries/injuries.service.ts
lib/api/injuries/use-injuries.ts
lib/i18n/dictionaries/student/cidera.ts
store/injury-form-store.ts
```

## Catatan Flow Pelatih

Flow pelatih masih memakai mock `localStorage` dengan key `ssb-injury-reports`. Endpoint berikut belum diaktifkan:

```text
GET   /api/v1/pwa/coach/injuries
PATCH /api/v1/pwa/coach/injuries/:id/recommend
PATCH /api/v1/pwa/coach/injuries/:id/status
```

Aktifkan `COACH_INJURY_API_ENABLED` hanya setelah kontrak backend pelatih tersedia dan bentuk responsnya sudah divalidasi.

## QA Minimum

1. Buka `/siswa/cidera` dan pastikan GET daftar terpanggil.
2. Klik **Ajukan Laporan Cedera**.
3. Pastikan dropdown kategori adalah Select shadcn dan keenam kategori tersedia.
4. Pastikan DatePicker dan pilihan Ringan/Sedang/Berat tetap terlihat.
5. Submit dan pastikan body hanya berisi `category` serta `detail`.
6. Pastikan daftar otomatis dimuat ulang setelah submit.
7. Buka **Riwayat** dan pastikan semua hasil GET daftar tampil.
8. Klik **Lihat detail** dan pastikan GET per-ID terpanggil.
9. Pastikan kategori, kronologi, status, tanggal, dan data review tampil sesuai respons.

## Catatan Error Browser

Stack yang hanya menunjuk ke `chrome-extension://.../installHook.js` dan `console.overrideMethod` berasal dari hook ekstensi browser seperti React DevTools. Komponen Select aplikasi tidak melakukan pemanggilan rekursif. Jika stack tersebut muncul kembali, lakukan hard refresh dan uji sementara tanpa ekstensi sebelum menyimpulkan ada recursion di aplikasi.
