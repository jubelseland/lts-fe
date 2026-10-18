# Profile Add Document — Technical Handoff

**Terakhir diperbarui:** 23 September 2026
**Scope:** fitur tambah, lihat, preview, dan unduh dokumen pada akun siswa `/siswa/dashboard/akun`  
**Status:** UI dan integrasi client sudah tersedia; backend upload/detail/download dikonsumsi melalui service terpisah.

## Tujuan fitur

Fitur ini menangani dokumen identitas siswa dengan dua jalur dokumen yang jelas:

- **Indonesia (WNI):** Kartu Keluarga dan Akta Kelahiran.
- **Luar negeri (WNA):** Passport dan Birth Certificate.

Region dokumen diambil otomatis dari `nationality_code`/`nationality` profile saat siswa menekan **Tambah**. Pilihan ini tidak diturunkan dari bahasa aplikasi, karena siswa Indonesia tetap dapat menggunakan bahasa Inggris. Jika nationality belum tersedia, barulah UI menyediakan fallback pemilihan region manual.

## Flow pengguna

~~~
Akun siswa
  ↓ klik Tambah / empty state
Profile menentukan wilayah dokumen
  ├─ nationality WNI → Indonesia
  ├─ nationality WNA → luar negeri
  └─ nationality belum tersedia → fallback pilih wilayah
        ↓
Bottom sheet: pilih jenis dokumen
        ↓
Bottom sheet: pilih file
        ↓
Upload multipart ke API
        ↓
Refresh data dari server
        ↓
Baris dokumen tampil sebagai Lihat / Lengkap
        ↓ klik baris
Bottom sheet detail langsung membuka preview
        ├─ scroll preview untuk file panjang
        ├─ expand preview ke fullscreen
        └─ unduh dokumen
~~~

### Aturan bisnis

- Region mengikuti `nationality_code`/`nationality` profile. Pemilihan manual hanya fallback ketika data nationality belum tersedia.
- Jenis dokumen wajib dipilih, walaupun user tidak mengetik nama dokumen.
- Jenis yang sudah terunggah tidak ditawarkan lagi pada create flow.
- WNI tidak menampilkan passport atau `foreign_birth_certificate`.
- WNA tidak menampilkan family card atau `birth_certificate` Indonesia; tipe WNA lainnya seperti `kitas` diterima dari katalog backend.
- Bahasa aplikasi hanya memengaruhi label `id/en`, bukan region dokumen.
- Empty state menggunakan status yang jelas: **Belum lengkap** / **Belum ada dokumen**, bukan daftar file palsu.
- Setelah upload sukses, data harus diambil ulang dari server agar tetap tampil setelah refresh browser.

## Struktur file

~~~
docs/profileAddDocument/HANDOFF.md

app/siswa/dashboard/akun/
├── page.tsx
├── _components/
│   ├── document-detail-sheet.tsx
│   ├── document-region-option.tsx
│   ├── document-type-icon.tsx
│   ├── document-upload-sheet.tsx
│   └── documents-card.tsx
└── _utils/
    └── documents.ts

components/ui/bottom-sheet.tsx

lib/api/students/
├── student-documents.adapter.ts
├── student-documents.schemas.ts
├── student-documents.service.ts
└── use-student-documents.ts
~~~

### Ownership

- `page.tsx` mengatur orchestration: query, selected document, modal state, upload, retry, dan download.
- `akun/_components` berisi UI dan interaksi yang hanya digunakan halaman akun siswa.
- `akun/_utils/documents.ts` berisi mapping nationality ke region, filter tipe, validasi extension, MIME, dan ukuran file.
- `lib/api/students` berisi kontrak response, adapter view model, service request, dan React Query hook.
- `components/ui/bottom-sheet.tsx` adalah primitive bersama; jangan membuat modal baru khusus fitur ini.
- State sementara flow upload tetap lokal di `DocumentUploadSheet`; tidak perlu dipindah ke `lib` karena belum dipakai lintas halaman.

## Kontrak API

### Katalog jenis dokumen

~~~http
GET /api/v1/pwa/student/documents/types
~~~

Response penting:

~~~ts
type StudentDocumentTypeResponse = {
  document_type_code: string;
  document_type: string | null;
  document_type_labels: { id?: string; en?: string } | null;
  is_uploaded: boolean;
  document_id: string | number | null;
};
~~~

Kode yang sudah terlihat dari backend:

~~~text
family_card
birth_certificate
passport
foreign_birth_certificate
~~~

### Daftar dokumen siswa

~~~http
GET /api/v1/pwa/student/documents
~~~

Endpoint ini menjadi sumber status aktual dokumen yang sudah tersimpan. UI menggabungkan katalog `types` dengan daftar dokumen aktual supaya hasil upload tidak kembali menjadi empty setelah refresh.

### Upload dokumen

~~~http
POST /api/v1/pwa/student/documents
Content-Type: multipart/form-data
~~~

Multipart fields:

| Field | Nilai |
|---|---|
| `document_type` | kode tipe dari endpoint `types`, bukan label tampilan |
| `file` | binary file |

Contoh:

~~~text
document_type = family_card
file          = kartu-keluarga.pdf
~~~

`Content-Type` multipart tidak diatur manual oleh client agar browser dapat membuat boundary yang benar.

### Detail dokumen

~~~http
GET /api/v1/pwa/student/documents/{documentId}
~~~

Response detail memuat:

~~~ts
{
  id: string;
  document_type: string;
  document_type_code: string;
  document_type_labels: { id?: string; en?: string } | null;
  file_path: string | null;
  original_name: string | null;
  mime_type: string | null;
  file_size: number | null;
  created_at: string | null;
  updated_at: string | null;
}
~~~

`file_path` adalah signed URL sementara dan digunakan untuk preview. Jangan menyimpan signed URL sebagai sumber data permanen di client.

### Download dokumen

~~~http
GET /api/v1/pwa/student/documents/{documentId}/download
~~~

Client membaca response sebagai `Blob`, membuat object URL sementara, lalu memulai download dengan `original_name` yang sudah disanitasi. Request tetap membawa auth dan `X-Active-Actor` melalui helper service yang sama dengan endpoint protected lain.

### Update dokumen

Backend juga menyediakan endpoint berikut:

~~~http
POST /api/v1/pwa/student/documents/{documentId}
~~~

Belum dihubungkan ke UI. Jika nanti dibutuhkan fitur ganti file, gunakan detail row yang sama dan tambahkan action replace tanpa mengubah kontrak create upload.

## Detail desain UI

### Biodata yang tidak editable

- Email siswa tidak menjadi field update biodata siswa.
- Gender dibaca dari `gender_code`/`gender` profile API dan ditampilkan sebagai field read-only.
- Gender tidak masuk ke payload `PATCH /api/v1/pwa/student/me`; jika API mengirim laki-laki, UI menampilkan Laki-laki, dan jika mengirim perempuan, UI menampilkan Perempuan.

### Add flow

`DocumentUploadSheet` memakai shared `BottomSheet` dengan tiga langkah:

1. Region: Indonesia (WNI) atau Luar negeri (WNA).
2. Jenis: pilihan server yang sudah difilter berdasarkan region.
3. File: input PDF/JPG/PNG maksimal 10 MB.

Back berpindah satu langkah ke belakang. Close, Escape, dan drag down menutup sheet melalui primitive shared.

Tidak ada lagi:

- input nama dokumen;
- input negara penerbit;
- banner penjelasan kategori yang redundant;
- pilihan region permanen di kartu akun;
- draft lokal yang dapat berbeda dengan server.

### Empty state

Kartu `Dokumen Siswa` menampilkan satu empty state yang actionable ketika belum ada dokumen:

- label status **Belum lengkap**;
- pesan singkat bahwa dokumen resmi perlu ditambahkan;
- ikon dokumen dengan motion ringan;
- affordance panah / klik yang membuka flow pilih region.

Animasi menghormati `prefers-reduced-motion`. Empty state tidak menampilkan baris dokumen dengan status `Needs upload` karena itu membuat dokumen terlihat sudah ada padahal file kosong.

### Uploaded state

- Header kartu hanya menampilkan satu status keseluruhan: **Lengkap** jika semua tipe pada region sudah terunggah.
- Row setiap file menampilkan nama dokumen dan status **Sudah diunggah** / **Lihat**.
- Tidak ada tombol preview tambahan di dalam detail row.
- Klik row langsung membuka `DocumentDetailSheet` dan mengambil detail berdasarkan `documentId`.

### Preview detail

Detail dokumen memakai bottom sheet yang sama:

- mode normal menampilkan preview dan metadata file;
- PDF atau gambar panjang memiliki area preview scrollable sendiri;
- scrollbar area preview disembunyikan, tetapi gesture scroll tetap aktif;
- tombol expand berada di pojok kanan bawah preview;
- expand mengubah sheet menjadi mode fullscreen dengan transisi `300ms`;
- saat fullscreen, metadata disembunyikan supaya area file lebih luas;
- tombol minimize mengembalikan ukuran normal;
- tombol **Unduh dokumen** tetap tersedia.

Untuk PDF, client menggunakan `iframe` dengan area tinggi tetap di dalam container scroll. Browser PDF viewer dapat memiliki perilaku internal sendiri, terutama bila URL berasal dari domain storage berbeda; scrollbar container aplikasi tetap disembunyikan melalui CSS.

## Validasi client

Validasi client hanya untuk feedback cepat. Backend tetap menjadi validator terakhir.

~~~ts
const DOCUMENT_ACCEPT = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";
const DOCUMENT_MAX_SIZE = 10 * 1024 * 1024;
~~~

File diterima jika:

- MIME termasuk PDF/JPEG/PNG; atau
- MIME kosong tetapi extension valid.

File ditolak jika extension/MIME tidak didukung atau ukuran lebih dari 10 MB.

## Security dan privacy

Dokumen siswa berpotensi memuat PII. Backend wajib tetap:

- memvalidasi MIME, extension, ukuran, dan isi file;
- mengotorisasi student dan active actor;
- menyimpan file di private storage;
- menggunakan signed URL dengan masa berlaku terbatas;
- memakai nama file server-side yang aman;
- melakukan content/antivirus validation bila tersedia;
- mencatat upload, preview/download, dan review bila diperlukan.

Jangan log signed URL atau isi file ke console produksi.

## QA checklist

### Add/upload

- [ ] Klik **Tambah** pada profile dengan nationality membuka tipe dokumen region tersebut.
- [ ] Profile tanpa nationality membuka fallback langkah region.
- [ ] Profile dengan `nationality_code: wni` otomatis menampilkan region Indonesia.
- [ ] Profile dengan `nationality_code: wna` otomatis menampilkan region luar negeri.
- [ ] WNI hanya menampilkan Family Card dan Birth Certificate.
- [ ] WNA menampilkan tipe non-Indonesia dari server, termasuk Passport, Birth Certificate luar negeri, KITAS, atau tipe internasional baru.
- [ ] Ganti bahasa aplikasi tidak mengganti region dokumen.
- [ ] Jenis yang dipilih dikirim sebagai code backend.
- [ ] Upload memakai multipart dengan field `document_type` dan `file`.
- [ ] PDF/JPG/PNG valid diterima, file >10 MB ditolak sebelum request.
- [ ] Back file → jenis berfungsi; back ke region hanya tersedia pada fallback nationality kosong.
- [ ] Error API menyediakan retry dan tidak membuat sheet macet.
- [ ] Setelah upload, row tetap tampil setelah reload browser.

### Detail/preview/download

- [ ] Klik row uploaded langsung membuka detail dan preview.
- [ ] Tidak ada tombol `Lihat preview` tambahan yang redundant.
- [ ] File panjang dapat digeser pada area preview.
- [ ] Scrollbar preview tidak terlihat tetapi scroll tetap berfungsi.
- [ ] Expand/minimize berjalan smooth dan tidak membuat halaman utama ikut scroll.
- [ ] Metadata tersembunyi hanya saat fullscreen.
- [ ] Download memanggil endpoint `/download`, bukan mengambil file path mentah sebagai download utama.
- [ ] Nama file hasil download tetap aman dan terbaca.
- [ ] Signed URL yang expired menampilkan error/retry yang jelas.
- [ ] 401 mengikuti mekanisme session expired aplikasi.

## Verifikasi lokal

Jalankan dari root project:

~~~bash
npx tsc --noEmit --pretty false
npx eslint app/siswa/dashboard/akun lib/api/students/student-documents.adapter.ts lib/api/students/student-documents.schemas.ts lib/api/students/student-documents.service.ts lib/api/students/use-student-documents.ts lib/i18n/dictionaries/student/profile.ts
npm run build
git diff --check
~~~

Catatan: `npm run lint` penuh masih dapat melaporkan error lama di area project lain. Gunakan lint target di atas untuk memvalidasi scope fitur ini.

## File rujukan

- [Page akun siswa](../../app/siswa/dashboard/akun/page.tsx)
- [Upload bottom sheet](../../app/siswa/dashboard/akun/_components/document-upload-sheet.tsx)
- [Detail dan preview bottom sheet](../../app/siswa/dashboard/akun/_components/document-detail-sheet.tsx)
- [Kartu dokumen](../../app/siswa/dashboard/akun/_components/documents-card.tsx)
- [Aturan region dan validasi file](../../app/siswa/dashboard/akun/_utils/documents.ts)
- [API service](../../lib/api/students/student-documents.service.ts)
- [API schema](../../lib/api/students/student-documents.schemas.ts)
- [API adapter](../../lib/api/students/student-documents.adapter.ts)
- [React Query hooks](../../lib/api/students/use-student-documents.ts)
- [Shared bottom sheet](../../components/ui/bottom-sheet.tsx)
