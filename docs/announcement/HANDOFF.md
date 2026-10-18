# Home Content — Pengumuman & Banner

**Terakhir diperbarui:** 14 September 2026
**Scope:** PWA siswa dan pelatih
**Status:** Live API integration

Dokumen ini menggabungkan handoff **pengumuman** dan **banner beranda**. Keduanya memakai domain API shared karena endpoint tidak dipisah berdasarkan halaman siswa atau pelatih.

## Status implementasi

Sudah selesai:

- Dashboard siswa mengonsumsi profile, banner, dan announcement dari API.
- Dashboard pelatih mengonsumsi banner dan announcement dari API yang sama.
- Detail announcement tersedia untuk siswa dan pelatih.
- Detail banner tersedia untuk siswa dan pelatih.
- Detail announcement dan banner memakai komponen visual shared.
- Data tervalidasi dengan Zod dan diambil menggunakan TanStack Query.
- Index carousel banner dan announcement dikontrol Zustand.
- Target audience announcement sudah disiapkan untuk all, role, dan format target object/array termasuk `target_type` + `target_id`.
- Isi HTML dari CKEditor dirender melalui sanitizer khusus.

Belum ada halaman daftar penuh /pengumuman atau /banner. Saat ini list dipakai sebagai teaser di dashboard dan detail dibuka berdasarkan ID API.

## Route

| Route | Pengguna | Sumber |
|---|---|---|
| /siswa/dashboard | Siswa | Banner carousel + announcement terbaru |
| /pelatih/dashboard | Pelatih | Banner carousel + announcement terbaru |
| /siswa/banner/[id] | Siswa | Detail banner shared |
| /pelatih/banner/[id] | Pelatih | Detail banner shared |
| /siswa/pengumuman/[id] | Siswa | Detail announcement shared |
| /pelatih/pengumuman/[id] | Pelatih | Detail announcement shared |

Wrapper route hanya mengambil id dari useParams. UI dan query tidak diduplikasi antara siswa dan pelatih.

## Endpoint shared

fetchApi otomatis menambahkan prefix /api/v1, token Bearer, dan X-Active-Actor dari session aktif.

| Method | Path service | URL backend |
|---|---|---|
| GET | /pwa/ssb-profile | /api/v1/pwa/ssb-profile |
| GET | /pwa/home/banners | /api/v1/pwa/home/banners |
| GET | /pwa/home/banners/{id} | /api/v1/pwa/home/banners/{id} |
| GET | /pwa/announcements?per_page=15 | /api/v1/pwa/announcements?per_page=15 |
| GET | /pwa/announcements/{id} | /api/v1/pwa/announcements/{id} |

File service dan query:

~~~
lib/api/home/home.schemas.ts
lib/api/home/home.service.ts
lib/api/home/use-home.ts
lib/api/home/home.catalog.ts
~~~

Semua endpoint membutuhkan session login. Jika token atau user session belum tersedia, query tidak dijalankan.

## Bentuk data

### Profile

~~~json
{
  "name": "FC Binna Banua",
  "image": "https://.../logo.webp"
}
~~~

### Banner

~~~json
{
  "id": "01a099cb-db79-711f-a0a2-c4bd33ce53e8",
  "tenant_id": "01a08e0b-db68-7375-a539-719440025b70",
  "image_path": "https://.../home-banners/banner.webp",
  "description": "<p>Keterangan banner</p>",
  "sort_order": 0,
  "is_active": true,
  "created_at": "2026-09-13T08:04:29.000000Z",
  "updated_at": "2026-09-13T08:04:29.000000Z"
}
~~~

### Announcement

~~~json
{
  "id": "01a099cd-17e9-724a-92fc-695ded58790c",
  "title": {
    "id": "AYIS PILIHAN Terbaik",
    "en": "AYIS PILIHAN Terbaik"
  },
  "content": {
    "id": "<p>Isi pengumuman dari CKEditor</p>",
    "en": "<p>Announcement body from CKEditor</p>"
  },
  "attachment_path": "https://.../announcements/attachments/file.webp",
  "published_at": "2026-09-13T15:07:15+07:00",
  "expires_at": null,
  "target": [
    { "target_type": "all", "target_id": null }
  ]
}
~~~

Schema menggunakan passthrough agar field tambahan dari backend tidak mematahkan parsing. ID string maupun number dinormalisasi menjadi string.

## Target audience announcement

Backend boleh mengirim target atau targets dalam format string, object, atau array.

Contoh yang diterima:

~~~json
{ "target": "all" }
~~~

~~~json
{ "target": { "type": "role", "value": "student" } }
~~~

~~~json
{
  "targets": [
    { "type": "role", "value": "student" },
    { "type": "role", "value": "coach" }
  ]
}
~~~

Format response yang digunakan API saat ini juga dapat berbentuk:

~~~json
{
  "target": [
    { "target_type": "all", "target_id": null }
  ]
}
~~~

Role yang sudah dinormalisasi:

| Target | Actor yang cocok |
|---|---|
| student, siswa, pemain | Siswa |
| coach, pelatih, teacher | Pelatih |
| employee, official, staff, admin | Official/employee |
| all, everyone, semua | Semua actor |

Actor aktif dibaca dari user.active_actor, lalu fallback ke user.role.

Target age_class, squad, dan ID siswa belum difilter di client karena atribut pembandingnya belum tersedia di session PWA. Untuk sementara backend tetap menjadi source of truth untuk target non-role tersebut.

Helper terkait:

~~~ts
isAnnouncementVisibleForActor(announcement, actor)
getAnnouncementAudienceLabel(announcement, lang)
getAnnouncementTitle(announcement, lang)
getAnnouncementContent(announcement, lang)
~~~

Lokasi: lib/api/home/home.catalog.ts.

## Tampilan detail

Detail memakai gaya article reader yang konsisten dengan warna SSB:

- Header ringkas dengan tombol kembali, logo, dan nama SSB.
- Kategori dan metadata berada di atas judul.
- Judul memakai data API, bukan teks placeholder.
- Gambar attachment/banner memakai frame landscape.
- Isi artikel dirender setelah gambar.
- Warna utama: biru SSB, orange accent, putih, slate, dan emerald untuk status aktif.

Komponen shared:

~~~
components/features/announcements/announcement-detail-view.tsx
components/features/home/home-banner-detail-view.tsx
components/features/announcements/announcement-rich-text.tsx
components/features/announcements/announcement-share-sheet.tsx
~~~

## Rich text CKEditor

AnnouncementRichText melakukan sanitasi sebelum dangerouslySetInnerHTML. Tag yang didukung:

~~~
p, br, ul, ol, li
strong, b, em, i, u, s, del
h2, h3, h4, blockquote
a, img, hr
sub, sup, span
figure, figcaption
table, thead, tbody, tfoot, tr, th, td
~~~

Attribute berbahaya seperti inline event handler dan style bebas dihapus. Link hanya menerima http, https, mailto, anchor, atau path relatif. target dan rel ditambahkan otomatis ke link eksternal.

Banner description juga melewati renderer yang sama agar format HTML dari CKEditor tidak hilang.

## Spesifikasi file gambar

Announcement attachment sekarang disamakan dengan frame detail banner:

~~~
Rasio: 1.65 : 1
Orientasi: Landscape
Rekomendasi: 1320 × 800 px
~~~

Implementasi detail menggunakan aspect-[1.65/1] dan object-cover. File portrait lama akan ter-crop di tengah. Agar tidak ada bagian penting yang terpotong, pihak SSB harus upload file landscape dengan rasio 1.65:1.

Home carousel di dashboard menggunakan frame yang lebih lebar (2.55:1). Banner detail tetap menggunakan frame 1.65:1 agar nyaman dibaca sebagai artikel/media detail.

## Dashboard behavior

### Banner

- Hanya banner is_active === true yang ditampilkan.
- Diurutkan berdasarkan sort_order ascending.
- Carousel memiliki autoplay 5 detik.
- Autoplay berhenti jika user mengaktifkan reduced motion.
- Tombol panah dan dot pagination tersedia jika lebih dari satu banner.
- Klik media membuka detail sesuai role:
  - siswa → /siswa/banner/{id}
  - pelatih → /pelatih/banner/{id}

Implementasi carousel: components/features/student/home-banner-carousel.tsx.

Catatan: nama folder lama mengandung student, tetapi komponennya sudah menerima detailBasePath dan dipakai bersama oleh dashboard pelatih.

### Announcement

- Dashboard mengambil maksimal 15 item.
- Item difilter dengan `isAnnouncementVisibleForActor`, termasuk `published_at` dan `expires_at`.
- Item diurutkan berdasarkan `published_at` terbaru.
- Dashboard siswa dan pelatih menampilkan carousel announcement yang sama secara role-aware.
- Carousel berganti otomatis setiap 5 detik, mendukung swipe horizontal, tombol panah, dan dot pagination.
- Announcement yang sudah melewati `expires_at` atau belum mencapai `published_at` tidak ditampilkan.
- Klik card membuka detail item aktif dengan ID API.
- Body lengkap selalu diambil dari endpoint detail, bukan dari notifikasi.

Implementasi logic carousel: `lib/api/home/use-announcement-carousel.ts`.

## Relasi dengan notifikasi

Notifikasi tetap menjadi modul terpisah:

| Modul | Endpoint | Peran |
|---|---|---|
| Notifikasi | GET /api/v1/pwa/notifications | Inbox dan deep link |
| Announcement | GET /api/v1/pwa/announcements/{id} | Isi artikel resmi |

Untuk kind === "announcement", notifikasi mengarahkan user ke route detail. Isi lengkap tetap dibaca dari endpoint announcement shared.

Jangan memakai notification.body sebagai isi artikel utama.

## Zustand

Store carousel:

~~~
store/home-ui-store.ts
~~~

State yang disimpan:

~~~ts
activeBannerIndex: number
activeAnnouncementIndex: number
setActiveBannerIndex(index)
setActiveAnnouncementIndex(index)
nextBanner(total)
previousBanner(total)
resetBanner()
nextAnnouncement(total)
previousAnnouncement(total)
resetAnnouncement()
~~~

State ini hanya UI state carousel, bukan cache data API. Cache server state tetap dikelola TanStack Query.

## QA minimum

1. Login sebagai siswa dan buka dashboard.
2. Pastikan banner diambil dari /pwa/home/banners.
3. Klik banner → /siswa/banner/{id}.
4. Pastikan image banner tetap proporsional dan tidak ada frame kosong yang mengganggu.
5. Pastikan announcement terbaru tampil lebih dahulu di carousel.
6. Geser announcement atau tunggu autoplay → item berikutnya tampil tanpa mengubah route.
7. Klik announcement aktif → /siswa/pengumuman/{id}.
8. Pastikan judul, tanggal, audience, attachment landscape, dan isi CKEditor tampil.
9. Uji strong, em, ul, ol, heading, link, dan tabel dari content HTML.
10. Login sebagai pelatih dan ulangi alur yang sama.
11. Pastikan route pelatih membuka detail shared:
   - /pelatih/banner/{id}
   - /pelatih/pengumuman/{id}
12. Uji target all, student, dan coach dengan actor yang berbeda.
13. Uji announcement dengan `expires_at` lampau dan `published_at` mendatang → tidak tampil.
14. Uji ID detail yang tidak tersedia → state unavailable, bukan dummy content.

## Validasi terakhir

- npx tsc --noEmit ✅
- ESLint file terkait: 0 error ✅
- git diff --check ✅
- npm run build ✅

## File penting

~~~
app/siswa/dashboard/page.tsx
app/pelatih/dashboard/page.tsx
app/siswa/banner/[id]/page.tsx
app/pelatih/banner/[id]/page.tsx
app/siswa/pengumuman/[id]/page.tsx
app/pelatih/pengumuman/[id]/page.tsx

components/features/student/home-banner-carousel.tsx
components/features/coach/dashboard/announcement-preview.tsx
app/siswa/dashboard/_components/dashboard-announcement.tsx
components/features/home/home-banner-detail-view.tsx
components/features/announcements/announcement-detail-view.tsx
components/features/announcements/announcement-rich-text.tsx
components/features/announcements/announcement-share-sheet.tsx

lib/api/home/home.schemas.ts
lib/api/home/home.service.ts
lib/api/home/home.catalog.ts
lib/api/home/use-home.ts
lib/api/home/use-announcement-carousel.ts
store/home-ui-store.ts
lib/nav/section-back.ts
~~~
