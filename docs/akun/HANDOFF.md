# Akun Siswa — Technical Handoff

**Terakhir diperbarui:** 13 September 2026
**Scope:** PWA siswa `/siswa/dashboard/akun`
**Status:** UI akun terpisah menjadi modul lokal; dokumen siswa sudah memakai endpoint tipe, daftar, upload, detail, dan download backend.

## Ringkasan

Route akun menjadi komposisi tipis. Projection data akun, state modal, upload foto, dan aksi halaman tetap di page; UI per bagian berada di `_components`; normalisasi dan validasi yang hanya diperlukan akun berada di `_utils`; kontrak dokumen siswa berada di `lib/api/students`.

Flow dokumen saat ini:

1. Siswa membuka `/siswa/dashboard/akun`.
2. Halaman meminta katalog tipe dari `GET /api/v1/pwa/student/documents/types` dan dokumen yang sudah tersimpan dari `GET /api/v1/pwa/student/documents`.
3. Region dokumen otomatis mengikuti `nationality_code`/`nationality` profile; pilihan ini tidak mengikuti bahasa aplikasi. Jika nationality belum tersedia, sheet menyediakan fallback pemilihan region.
4. Kartu dan sheet hanya menampilkan tipe yang sesuai:
   - WNI: `family_card` dan `birth_certificate`.
   - WNA: semua tipe non-Indonesia yang dikirim endpoint, misalnya `passport`, `foreign_birth_certificate`, atau `kitas`.
5. Siswa wajib memilih satu tipe yang tersedia dari daftar server.
6. Siswa memilih file PDF/JPG/PNG maksimal 10 MB.
7. Client mengirim multipart dengan `document_type` berisi `document_type_code` dan `file` berisi file pilihan.
8. Setelah berhasil, query tipe dan daftar dokumen di-invalidate sehingga status kartu kembali mengikuti server setelah refresh maupun navigasi ulang.
9. Jika dokumen sudah tersedia, satu status `Lengkap` ditampilkan di header kartu. Baris dokumen menjadi tombol `Lihat` yang langsung membuka preview di bottom sheet.
10. Detail diambil dari endpoint per dokumen. Preview memiliki area scroll khusus, tombol expand ke fullscreen, dan aksi unduh melalui endpoint download terproteksi.

Tidak ada input nama dokumen, input negara penerbit, banner penjelasan, atau draft lokal. Bahasa aplikasi hanya menentukan label `id/en`; nationality profile menentukan region dokumen dan mencegah tipe Indonesia serta internasional tampil bersamaan.

## Struktur file

```text
docs/akun/HANDOFF.md

app/siswa/dashboard/akun/
├── page.tsx
├── _components/
│   ├── account-card.tsx
│   ├── account-header.tsx
│   ├── account-settings.tsx
│   ├── contact-card.tsx
│   ├── document-detail-sheet.tsx
│   ├── document-region-option.tsx
│   ├── document-type-icon.tsx
│   ├── document-upload-sheet.tsx
│   ├── documents-card.tsx
│   ├── guardian-card.tsx
│   ├── personal-data-card.tsx
│   ├── stats-card.tsx
│   └── ...
└── _utils/
    ├── documents.ts
    └── student-account-view.ts

components/ui/bottom-sheet.tsx
lib/api/students/
├── student-documents.adapter.ts
├── student-documents.schemas.ts
├── student-documents.service.ts
└── use-student-documents.ts
lib/nav/section-back.ts
lib/nav/use-section-back.ts
lib/i18n/dictionaries/student/profile.ts
```

### Batas ownership

- `_components` hanya berisi visual dan interaksi khusus akun siswa.
- `_utils` hanya berisi helper presentation, validasi file, dan mapping tipe dokumen berdasarkan region yang tidak menjadi kontrak backend.
- `page.tsx` memegang orchestration state: tab, modal edit, preview foto, dan pembukaan sheet.
- `lib/api/students` memegang schema transport, adapter response, service request, dan React Query hook dokumen.
- `StudentDocumentUploadInput` hanya menjadi input transport (`documentType` + `File`); schema response tidak mencampur object `File` dengan data server.
- State UI akun tidak dipindahkan ke `lib` karena belum dipakai lintas halaman.

## Kontrak API dokumen

### GET tipe dokumen

```text
GET /api/v1/pwa/student/documents/types
```

Response yang dikonsumsi:

```ts
{
  success: boolean;
  message: string;
  data: Array<{
    document_type_code: string;
    document_type: string | null;
    document_type_labels: { id?: string; en?: string } | null;
    is_uploaded: boolean;
    document_id: string | number | null;
  }>;
  meta: unknown;
}
```

Client memilih label sesuai bahasa aplikasi dengan fallback berurutan: label bahasa aktif, `document_type`, lalu nama yang dibentuk dari `document_type_code`.

### GET dokumen siswa

```text
GET /api/v1/pwa/student/documents
```

Response daftar dokumen dipakai sebagai sumber kebenaran tambahan untuk status upload. Endpoint tipe tetap menjadi sumber katalog pilihan; adapter mencocokkan `document_type_code` atau label `document_type` dari daftar aktual dengan katalog tipe. Jika dokumen sudah tersimpan, region akun di-infer dari kode tipe sehingga kartu tidak kembali ke empty state setelah refresh.

### POST upload dokumen

```text
POST /api/v1/pwa/student/documents
Content-Type: multipart/form-data
```

Multipart fields:

```text
document_type = family_card | birth_certificate | passport | foreign_birth_certificate | kode dari endpoint types
file          = binary file
```

Browser tidak mengatur header `Content-Type` secara manual supaya boundary multipart dibuat oleh `fetch`.

### Detail dokumen

```text
GET /api/v1/pwa/student/documents/{documentId}
```

Detail dipanggil ketika siswa menekan baris dokumen yang sudah diunggah. `file_path` hanya dipakai sebagai signed URL untuk preview; metadata seperti nama file, tipe MIME, ukuran, dan waktu upload ditampilkan di sheet.

### Download dokumen

```text
GET /api/v1/pwa/student/documents/{documentId}/download
```

Client memanggil endpoint download dengan token auth dan `X-Active-Actor`, membaca response sebagai binary blob, lalu memulai download dengan nama file server/original name yang sudah disanitasi.

### Endpoint yang terlihat tetapi belum dipakai UI

Bruno juga menunjukkan endpoint update dokumen:

```text
POST /api/v1/pwa/student/documents/{documentId}
```

Endpoint update belum dihubungkan karena UI saat ini belum menyediakan ganti file.

## UX bottom sheet

`DocumentUploadSheet` memakai `components/ui/bottom-sheet.tsx`, bukan modal centered. Flow sengaja dibuat tiga langkah pendek agar mobile tidak membutuhkan scrollbar internal:

```text
Pilih Indonesia (WNI) atau luar negeri (WNA)
    ↓
Pilih jenis dokumen dari server yang sudah difilter
    ↓
Pilih file dan unggah
```

Prinsip yang dipertahankan:

- region dokumen otomatis dikunci dari nationality profile; pemilihan manual hanya fallback ketika nationality belum tersedia;
- tipe dokumen wajib dipilih melalui tombol list, bukan diketik;
- tipe yang sudah `is_uploaded: true` ditampilkan sebagai lengkap dan tidak dipilih ulang melalui create upload;
- tombol back berpindah file → tipe; region hanya menjadi langkah back ketika nationality belum tersedia;
- close, Escape, dan drag down ditangani oleh primitive shared;
- tidak ada `overflow-y-auto` atau sticky footer yang membuat konten terpotong;
- validasi extension tetap menjadi fallback ketika browser mengirim MIME kosong;
- error tipe API, retry, error file, dan error upload ditampilkan di konteksnya;
- reduced-motion dan focus-visible state tetap digunakan.

## Navigasi back

Route akun memakai:

```ts
const { goBack } = useSectionBack();
```

Mapping deterministic di `lib/nav/section-back.ts`:

```text
/siswa/dashboard/akun → /siswa/dashboard
```

Implementasi memakai `router.push(href)`, bukan `router.back()`, sehingga deep link, refresh, atau history eksternal tidak membuat tombol macet atau kembali ke halaman yang tidak relevan.

## Security dan privacy

Dokumen seperti KK, akta, passport, dan national ID berisi PII. Client hanya melakukan validasi UX; backend tetap wajib:

- memvalidasi MIME, extension, ukuran, dan isi file;
- menyimpan file di private storage;
- mengotorisasi student/actor aktif;
- menggunakan signed URL atau endpoint download terproteksi;
- memakai nama file server-side;
- melakukan antivirus/content validation bila tersedia;
- mencatat upload, review, dan download.

## QA checklist

### API dan upload

- Response `types` dengan empat item tetap dipertahankan sebagai kontrak server.
- Response daftar `documents` yang berisi dokumen tersimpan mengubah status kartu menjadi uploaded.
- Pilihan WNI hanya menampilkan `family_card` + `birth_certificate`.
- Pilihan WNA menampilkan tipe non-Indonesia dari server, termasuk `passport`, `foreign_birth_certificate`, `kitas`, atau tipe internasional baru.
- Toggle bahasa mengganti label dari `document_type_labels.id/en`.
- Mengganti bahasa tidak mengganti region dokumen.
- Tipe yang diklik dikirim sebagai `document_type_code`, bukan label tampilan.
- Multipart POST berisi tepat field `document_type` dan `file`.
- File PDF/JPG/PNG valid diterima; MIME kosong dengan extension valid tetap diterima.
- File tipe lain atau lebih dari 10 MB ditolak sebelum request.
- Sukses upload menutup sheet dan me-refresh status dari query tipe serta daftar dokumen backend.
- Satu status `Lengkap` hanya muncul di header ketika semua tipe region sudah terunggah; row tidak mengulang status yang sama.
- Row dokumen yang sudah diunggah menampilkan affordance `Lihat` dan dapat dibuka dengan keyboard atau touch.
- Detail sheet mengambil `{documentId}` dari katalog/list, tidak dari label tampilan.
- Detail sheet tidak memiliki scrollbar internal pada mode detail. Baris dokumen langsung membuka preview dengan satu area scroll khusus agar PDF atau gambar panjang tetap bisa dibaca tanpa membuat seluruh sheet berantakan.
- Tombol expand di pojok preview mengubah sheet ke fullscreen dengan transisi ukuran yang halus; scrollbar disembunyikan tanpa mematikan gesture scroll.
- Download membaca response binary, menghasilkan nama file yang aman, dan menampilkan toast sukses/gagal.
- Detail/download 401 menghapus session seperti request terproteksi lain.
- Error API menampilkan pesan dan tombol retry; tidak ada state loading yang menggantung.

### Bottom sheet dan akun

- Sheet tidak memiliki scrollbar internal.
- Kartu tanpa region menampilkan empty state informatif, bukan pilihan WNI/WNA.
- Buka `Tambah` dengan nationality WNI/WNA langsung menuju tipe dokumen yang sesuai; fallback region hanya muncul jika nationality belum tersedia.
- Bahasa English pada akun Indonesia tidak memindahkan siswa ke WNA.
- WNI tidak melihat Passport atau `foreign_birth_certificate`.
- WNA tidak melihat Family Card atau `birth_certificate` Indonesia.
- Back dari file kembali ke tipe; back ke region hanya tersedia pada fallback nationality kosong.
- Pilih tipe membuka langkah file.
- Back dari file kembali ke pilihan tipe.
- Close, drag down, dan Escape menutup sheet.
- Tipe yang sudah uploaded tidak bisa dikirim ulang lewat create flow.
- Back dari akun selalu ke `/siswa/dashboard`, termasuk setelah refresh/deep link.
- Tab pribadi/orang tua dan modal biodata/guardian tetap berfungsi.

## Verifikasi

Jalankan dari root project:

```bash
npx tsc --noEmit --pretty false
npx eslint app/siswa/dashboard/akun lib/api/students/student-documents.adapter.ts lib/api/students/student-documents.schemas.ts lib/api/students/student-documents.service.ts lib/api/students/use-student-documents.ts lib/i18n/dictionaries/student/profile.ts
npm run build
git diff --check
```

Endpoint upload memerlukan sesi siswa yang valid, jadi verifikasi request aktual dilakukan lewat Bruno atau browser yang sudah login. Jangan menganggap HTTP 200 dari halaman tanpa request API sebagai bukti upload.
