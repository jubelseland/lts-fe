# Leaves — Technical Handoff

**Terakhir diperbarui:** 23 September 2026
**Scope:** PWA siswa `/siswa/izin`  
**Status integrasi:** live API untuk list, detail attachment, dan submit multipart.

## Ringkasan

Alur siswa saat ini:

1. Dashboard → Izin & Ketidakhadiran → `/siswa/izin`.
2. Halaman mengambil riwayat dari `GET /api/v1/pwa/student/leaves`.
3. Kartu riwayat menampilkan kategori, durasi inklusif, rentang tanggal, alasan, dan status.
4. Tombol **Lihat Bukti / Foto Surat** membuka bottom sheet dan mengambil detail via endpoint detail.
5. Form memakai date picker shadcn-style, validasi Zod, dan upload multipart.
6. Kategori **Sakit** wajib attachment; kategori **Izin** tidak menampilkan attachment dan tidak mengirim field `attachment`.

## Route dan file utama

```text
app/siswa/izin/page.tsx
app/siswa/izin/_components/leave-attachment-sheet.tsx
app/api/pwa-media/route.ts
components/cards/IzinCard.tsx
components/ui/date-picker.tsx
components/ui/bottom-sheet.tsx
store/leave-form-store.ts
lib/api/leaves/leaves.schemas.ts
lib/api/leaves/leaves.catalog.ts
lib/api/leaves/leaves.service.ts
lib/api/leaves/use-leaves.ts
lib/i18n/dictionaries/student/izin.ts
```

## Kontrak API

```text
GET  /api/v1/pwa/student/leaves
GET  /api/v1/pwa/student/leaves/{leaveId}
POST /api/v1/pwa/student/leaves

Authorization: Bearer <token>
```

POST juga mengirim header idempotensi dari kontrak API:

```text
Idempotency-Key: <unique-request-id>
```

Klien membuat UUID untuk setiap payload/intent submit. Jika request yang sama
diulang karena network error, key yang sama dipakai kembali; ketika payload
berubah (tanggal, alasan, atau attachment), key baru dibuat. TTL dan aturan
duplikasi pengajuan di hari yang sama tetap ditentukan oleh dashboard/backend.

Key dibuat setelah validasi form berhasil, disimpan sementara di `useRef`
berdasarkan fingerprint payload, lalu dihapus setelah submit sukses. Key tidak
dipersist ke localStorage; refresh halaman akan memulai intent baru.

Submit menggunakan `multipart/form-data`:

```text
start_date: YYYY-MM-DD
end_date: YYYY-MM-DD
reason: string
attachment: File (hanya kategori Sakit)
```

Service sengaja tidak menetapkan `Content-Type` manual untuk FormData supaya browser membuat boundary multipart dengan benar.

### Response list/detail

Envelope yang diharapkan:

```json
{
  "success": true,
  "message": "Berhasil",
  "data": [],
  "meta": null
}
```

Field model yang dipakai:

```text
id, start_date, end_date, reason
type / category / leave_type
status / status_code
attachment / attachment_url / attachment_path
attachment_name / original_name / mime_type
approver / coach_name / reviewed_by
created_at, updated_at
```

Schema `.passthrough()` agar field tambahan dari Laravel tidak mematahkan UI. URL attachment dapat berupa absolute URL, storage path, atau object `{ url, path, name, original_name, mime_type }`.

## Data dan state

### TanStack Query

`lib/api/leaves/use-leaves.ts` menyediakan:

```ts
leaveQueryKeys = {
  all: ["student-leaves"],
  mine: (studentScope) => ["student-leaves", "mine", studentScope],
  detail: (leaveId) => ["student-leaves", "detail", leaveId],
}

useStudentLeaves(user?.id)
useStudentLeave(leaveId)
useCreateLeave()
```

Submit berhasil meng-invalidate seluruh query `student-leaves`, sehingga riwayat mengambil data terbaru tanpa state lokal palsu.

### Zustand

`store/leave-form-store.ts` menyimpan:

- `view`: `list | form`
- `kind`: `SAKIT | IZIN`
- `startDate`, `endDate`, `reason`
- `attachment: File | null`
- error field dan `previewLeaveId`

Draft form tidak dipersist ke localStorage karena `File` tidak aman untuk dipersist.

### Zod

- `studentLeaveSchema`: normalisasi response list/detail.
- `leaveFormSchema`: tanggal, alasan 10–500 karakter, urutan tanggal, dan attachment conditional.
- `leaveAttachmentFileSchema`: JPG/PNG/PDF, maksimal 2 MB.
- `submitLeavePayloadSchema`: payload multipart sebelum service mengirim request.

## Aturan attachment

- Attachment wajib hanya jika `kind === "SAKIT"`.
- Saat user memilih `IZIN`, attachment dihapus dari Zustand dan input file di-reset.
- Gambar lebih besar dari sekitar 1,8 MB dioptimalkan ke JPEG sebelum submit (maksimum dimensi 1920 px), agar aman terhadap limit upload PHP/Laravel sekitar 2 MB.
- PDF tidak dikompres; jika melebihi 2 MB, submit dihentikan di klien.
- Jika server tetap mengembalikan `The attachment failed to upload`, UI menampilkan pesan lokal yang mengarahkan user untuk memilih ulang file.

## UI dan interaksi

- Date picker memakai `components/ui/date-picker.tsx` dan tampil satu kolom penuh (`w-full`) agar popover tidak menimpa field alasan.
- Summary ketidakhadiran memakai kartu horizontal-kompak dan selalu menampilkan unit durasi (`8 hari`, `0 hari`) agar angka tidak ambigu.
- Kartu riwayat menampilkan keterangan satu baris dengan ellipsis dan waktu pengajuan kecil di bawahnya; bottom sheet hanya menampilkan kategori + waktu pengajuan (tanpa rentang tanggal) dan detail keterangan di bawah preview.
- Kartu kategori Sakit menggunakan aksen rose/pink; kategori Izin memakai aksen sky.
- Preview attachment bukan modal tengah. `LeaveAttachmentSheet` memakai `BottomSheet` dengan:
  - lazy GET detail;
  - merge detail/list yang mempertahankan metadata attachment list jika detail mengembalikan `null`;
  - header hanya menampilkan kategori dan waktu pengajuan; rentang tanggal serta nama file storage/UUID tidak ditampilkan ke user;
  - preview gambar native atau PDF iframe melalui `/api/pwa-media?url=...` agar signed URL R2 dengan `Content-Disposition: attachment` tetap dirender inline;
  - scrollbar bottom sheet dan scrollbar native PDF di-clipping/hide tanpa mematikan scroll touch/wheel;
  - loading, error, retry, dan unavailable state;
  - tautan simpan/unduh bila URL tersedia.
- Status list dipetakan ke `pending`, `approved`, atau `rejected` dari `status/status_code`.
- Jika response tidak mengirim field kategori, `getLeaveKind()` memakai attachment dan kata kunci alasan sakit sebagai fallback agar riwayat tidak selalu terbaca sebagai Izin.
- Pesan error teknis seperti header idempotensi yang kosong dipetakan ke instruksi user-friendly; detail upload juga diberi pesan lokal.
- Response `409` dengan `error_code: LEAVE_DAILY_LIMIT` memakai judul khusus dan mempertahankan `message` backend (contoh: pengajuan hari ini sudah ada, coba lagi besok).

## QA minimum

1. Login siswa → `/siswa/izin`.
2. Pastikan GET list terpanggil dengan Bearer token.
3. List kosong menampilkan empty state, bukan data dummy.
4. Klik **Ajukan Ketidakhadiran** → form tampil.
5. Pastikan date picker penuh dan tanggal selesai tidak bisa sebelum tanggal mulai.
6. Pilih **Izin** → attachment hilang dan submit tidak mengirim `attachment`.
7. Pilih **Sakit** → attachment tampil dan wajib.
8. Upload JPG/PNG besar → ukuran dioptimalkan; upload >2 MB yang tidak dapat dikompres ditolak di klien.
9. Klik **Lihat Bukti / Foto Surat** → detail GET dan bottom sheet tampil.
10. Uji attachment gambar, PDF, URL kosong, dan error detail.
11. Submit sukses → toast muncul, form kembali ke list, dan query list ter-invalidate.
12. Cek Network → POST memiliki header `Idempotency-Key`; retry payload identik mempertahankan key yang sama.
13. Simulasikan error teknis idempotensi → alert tidak menampilkan istilah header/API mentah.
14. Gunakan attachment PDF signed URL → bottom sheet menampilkan preview inline dan tidak memulai download otomatis; unduh hanya lewat tombol unduh.

## Catatan / TODO

- Kontrak backend saat ini tidak memiliki field kategori pada contoh POST Bruno; `kind` dipakai untuk aturan UI/attachment, sedangkan payload tetap mengikuti kontrak `start_date`, `end_date`, `reason`, dan attachment opsional.
- Header idempotensi yang diwajibkan backend adalah `Idempotency-Key`. Jika kontrak backend berubah, sesuaikan `leaves.service.ts`.
- Idempotency key tidak menentukan aturan bisnis “satu pengajuan per hari”; dashboard/backend tetap harus mengembalikan error validasi jika kebijakan tersebut aktif (misalnya window 1 hari), dan UI menampilkan pesan server.
- Jika backend memiliki limit upload berbeda, sesuaikan `leaveAttachmentFileSchema` dan `IMAGE_TARGET_BYTES` secara bersamaan.
- Preview URL relative diasumsikan berada di `/storage/`; bila backend mengembalikan path khusus, perbarui `getLeaveAttachmentUrl()`.
- Production build repo masih memiliki error lama di modul QR (`qrcode` tidak ter-resolve) dan fetch Google Font saat network dibatasi; bukan berasal dari modul leaves.
