# Prestasi / Turnamen — Technical Handoff

**Terakhir diperbarui:** 11 September 2026  
**Scope:** PWA siswa `/siswa/turnamen` dan `/siswa/turnamen/[slug]`  
**Status integrasi:** live API untuk list, detail, dan roster tim. Sertifikat masih path privat (belum signed URL di staging).

## Ringkasan

Alur siswa saat ini:

1. Dashboard / menu lain → Riwayat Turnamen & Prestasi → `/siswa/turnamen`.
2. List mengambil `GET /api/v1/pwa/student/achievements`.
3. Header (`champ.webp`) dan bar statistik **tetap**; hanya daftar kartu yang discroll (scrollbar disembunyikan).
4. Juara 1 = kartu champion gelap + `header.webp`. Rank selain itu = kartu putih.
5. Latar list = `bg.webp` full section, sudut atas membulat, gradien putih di atas.
6. List kosong = `empty.webp` + copy i18n.
7. Tap kartu → `/siswa/turnamen/{id}` (ULID prestasi).
8. Detail menampilkan spesifikasi, roster `GET /api/v1/pwa/student/team/students`, dan blok sertifikat (gambar bila URL bisa dibuka; placeholder bila hanya path privat).
9. Sertifikat tap → `GlassBottomSheet` perbesar + unduh. **Tidak** ditampilkan di list.
10. Dock siswa **tidak** tampil di halaman ini (`shouldShowMobileDock` hanya dashboard + lainnya).

Aset maskot prestasi memakai **WebP + `next/image`**. PNG lama (`champ.png`, `bg.png`, `header.png`) sudah diganti.

## Route dan file utama

```text
app/siswa/turnamen/page.tsx
app/siswa/turnamen/[slug]/page.tsx
components/cards/TurnamenCard.tsx
components/ui/glass-bottom-sheet.tsx
lib/api/achievements/achievements.schemas.ts
lib/api/achievements/achievements.catalog.ts
lib/api/achievements/achievements.service.ts
lib/api/achievements/use-achievements.ts
lib/api/squads/squads.schemas.ts
lib/api/squads/squads.catalog.ts
lib/api/squads/squads.service.ts
lib/api/squads/use-squads.ts
lib/i18n/dictionaries/student/turnamen.ts
public/images/maskot/champ.webp
public/images/maskot/bg.webp
public/images/maskot/header.webp
public/images/maskot/empty.webp
app/api/pwa-media/route.ts
app/layout.tsx          # trap console.error/warn (filter bis_skin + anti-rekursi DevTools)
```

## Kontrak API

```text
GET /api/v1/pwa/student/achievements
GET /api/v1/pwa/student/achievements/{id}
GET /api/v1/pwa/student/team/students

Authorization: Bearer <token>
```

Fallback path tanpa `/api/v1` tetap dicoba di service.

### Response detail (contoh staging)

Envelope:

```json
{
  "success": true,
  "message": "Berhasil",
  "data": {},
  "meta": null
}
```

Field penting di `data`:

| Field | Catatan |
| --- | --- |
| `id` | ULID, dipakai sebagai `[slug]` |
| `title`, `level`, `organizer`, `location`, `rank` | Tampil di list + detail |
| `achievement_date` | Diformal ke tanggal lokal |
| `type` / `type_code` | `Tim` / `team` |
| `achievement_type.name` | Kategori (contoh LALIGA) |
| `squad.id` / `squad.name` | Nama skuad |
| `certificate_path` | Path privat S3, contoh `students/certificates/….webp` |
| `certificate_url` | **Belum ada di staging.** Kalau https signed, PWA pakai langsung sebagai `<img>` |

Pemetaan rank → kartu: `Juara 1` = gold/champion, `Juara 2` = silver/kartu putih, `Juara 3` = bronze/kartu putih.

Roster tim: `photo_path` di payload siswa sudah signed URL; foto roster bisa tampil. Sertifikat **tidak** di-sign.

## UI list

- Page `h-dvh overflow-hidden`. Hero + stats `shrink-0`. List `flex-1 min-h-0 overflow-y-auto` + `[scrollbar-width:none]`.
- `bg.webp` `absolute inset-0` di section (tidak ikut scroll kartu).
- Kartu Juara 1: `ChampionCard` + `header.webp`.
- Selain Juara 1: `TurnamenCard` putih, ikon medal, tanpa mascot champion.

## Sertifikat di detail

`pickCertificateSource` → `useAchievementCertificate` → `achievementsService.loadCertificateImage`.

Urutan kandidat bila path relatif:

1. `{api}/api/v1/pwa/student/achievements/{id}/certificate` (belum ada di staging)
2. `{origin}/api/pwa-media?path=` → proxy `{api}/storage/{path}` (404 untuk file privat S3)
3. `{api}/storage/{path}`

Jika semua gagal: placeholder dashed “Sertifikat tersimpan, tapi gambar belum bisa ditampilkan.” File tetap ada di payload; yang gagal hanya **baca gambar**.

Sertifikat remote/signed tetap `<img>`, bukan `next/image` (butuh `remotePatterns`).

## Console / overlay

`app/layout.tsx` membungkus `console.error` / `console.warn` untuk memfilter atribut extension `bis_skin_checked`. Getter harus mengembalikan **satu fungsi tetap** dan tidak `apply(console)` supaya tidak rekursi dengan React DevTools (`Maximum call stack size exceeded` di overlay). Sudah diperbaiki 11 Sep 2026.

## QA minimum

1. Login siswa → `/siswa/turnamen`.
2. GET list terpanggil dengan Bearer.
3. Header + stats tidak ikut scroll; hanya kartu yang geser; scrollbar tersembunyi.
4. Juara 1 kartu gelap + `header.webp`. Juara 2/3 kartu putih.
5. List kosong → `empty.webp` + “Belum ada prestasi tercatat.”
6. Tap kartu → `/siswa/turnamen/{id}`.
7. Detail: kategori, tingkat, skuad, penyelenggara, lokasi, tanggal.
8. Roster “Daftar siswa dalam tim” tampil / empty / error+retry.
9. Bila `certificate_path` ada: blok sertifikat tampil (gambar atau placeholder). Tap → sheet perbesar + Unduh bila src ada.
10. Sertifikat **tidak** muncul di list.
11. Hard refresh setelah ubah layout: overlay stack overflow tidak boleh muncul dari trap console.

## Catatan / TODO

- Staging harus mengirim `certificate_url` signed (sama pola foto siswa) atau endpoint stream `GET .../achievements/{id}/certificate` supaya gambar sertifikat tampil. **Jangan ubah PHP dari PWA repo ini tanpa request terpisah.**
- `app/api/pwa-media` hanya berguna untuk file publik `/storage/`.
- Dock siswa sengaja hidden di prestasi.
- Error overlay `chrome-extension://fmkadmapgofadopljbjfkapdkoienihi` = React DevTools; bedakan dari loop trap console di `layout.tsx`.
