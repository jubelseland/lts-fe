# Notifications — Technical Handoff

**Terakhir diperbarui:** 11 September 2026 (ikon per modul + unread = titik)  
**Scope:** PWA siswa dan PWA pelatih  
**Status integrasi:** inbox **live** ke `GET/POST/DELETE /api/v1/pwa/notifications`. Push FCM foreground/background **terintegrasi** ke `POST/DELETE /api/v1/pwa/push-tokens` via Firebase Cloud Messaging.

Inbox siswa dan pelatih memakai **satu UI + satu endpoint**. Role hanya beda judul, `homeHref`, empty copy, dan prefix deep-link.

Ini **bukan** modul pengumuman. Artikel resmi SSB ada di `docs/announcement/HANDOFF.md`. Notifikasi jenis `announcement` hanya pintu masuk ke `/pengumuman/{id}`.

## Ringkasan

1. `/siswa/notifikasi` dan `/pelatih/notifikasi` merender `NotificationInbox`.
2. List infinite-scroll, filter `all | unread | read`, mark-one / mark-all, delete-one / delete-all.
3. Kartu swipe: kanan = tandai dibaca (sky solid), kiri = hapus (rose solid). Diam = kartu putih; sedang geser = glass di kartu saja.
4. Filter atas memakai `SegmentedTabs` (reusable). Di halaman notifikasi warnanya **hitam–putih / slate**, rounded **`md`** (bukan kapsul).
5. Bell dashboard pelatih dan mobile dock memakai `useNotificationUnreadCount()`.
6. Deep-link role-aware lewat `getNotificationHref(notification, rolePathPrefix(role))`.

## Route

| Route | Implementasi | Sumber data |
|---|---|---|
| `/siswa/notifikasi` | `app/siswa/notifikasi/page.tsx` | Live API, prefix `/siswa` |
| `/pelatih/notifikasi` | `app/pelatih/notifikasi/page.tsx` | Live API, prefix `/pelatih` |
| `/siswa/dashboard` | bell (jika ada) | unread count |
| `/pelatih/dashboard` | bell live | `useNotificationUnreadCount()` |
| Dock bawah | `components/layouts/mobile-dock.tsx` | unread count |

## File utama

```text
app/siswa/notifikasi/page.tsx
app/pelatih/notifikasi/page.tsx
components/notifications/notification-inbox.tsx
components/notifications/notification-card.tsx
components/ui/segmented-tabs.tsx
components/ui/check.tsx
components/ui/delete.tsx
lib/api/notifications/notifications.schemas.ts
lib/api/notifications/notifications.catalog.ts
lib/api/notifications/notifications.service.ts
lib/api/notifications/use-notifications.ts
lib/i18n/dictionaries/student/notifikasi.ts
lib/i18n/dictionaries/coach/notifikasi.ts
lib/push-notifications.ts
```

Copy filter/swipe/toast inbox memakai key `student_notif_*` (shared). Pelatih hanya override judul + empty desc (`coach_notif_title`, `coach_notif_empty_desc`).

## Kontrak API

Endpoint **satu** untuk kedua role. Auth lewat Bearer.

```text
GET    /api/v1/pwa/notifications?page=1&per_page=15&status=unread|read
GET    /api/v1/pwa/notifications/unread-count
POST   /api/v1/pwa/notifications/{id}/read
POST   /api/v1/pwa/notifications/read-all
DELETE /api/v1/pwa/notifications/{id}
DELETE /api/v1/pwa/notifications

Authorization: Bearer <token>
```

`status` hanya dikirim jika bukan `all`. Default `per_page` = 15 (`NOTIFICATION_PAGE_SIZE`).

Envelope yang diharapkan:

```json
{
  "success": true,
  "message": "Berhasil",
  "data": [],
  "meta": { "current_page": 1, "per_page": 15, "total": 0, "last_page": 1 },
  "links": { "first": null, "last": null, "prev": null, "next": null }
}
```

Unread count:

```json
{
  "success": true,
  "data": { "unread_count": 0 }
}
```

Schema `.passthrough()` + parser longgar: `data` boleh array, atau `{ data | notifications | items }`. Item yang gagal Zod di-skip, bukan merusak list.

Field yang dipakai UI (banyak alias):

| UI | Sumber yang masuk akal |
|---|---|
| ID | `id` (string/number → string) |
| Judul | `title` (string atau `{ id, en }`) |
| Isi | `body` / `message` / `content` / `description` |
| Kind | `type` / `category` / `kind` / `notification_type` / `data.*` |
| Sudah dibaca | `is_read` / `status === "read"` / `read_at` |
| Link | `link` / `url` / `action_url` / `data.link` |
| Waktu | `created_at` |

## Deep-link

`getNotificationHref()` di catalog:

1. Kind `announcement` **tidak** memakai `link` mentah kalau itu dashboard atau `/pengumuman/{notification.id}`.
2. ID artikel diambil dari `announcement_id` / nested payload / `/pengumuman/{id}` di URL (asal bukan ID notifikasi).
3. Kalau payload tidak bawa ID, judul notifikasi dicocokkan ke `GET /pwa/announcements`.
4. Kind lain: URL API dulu, lalu fallback `related_id` / slug, dst.

| Kind | Siswa | Pelatih |
|---|---|---|
| `announcement` | `/siswa/pengumuman/{announcement_id}` — **bukan** `notification.id` | `/pelatih/pengumuman/{announcement_id}` |
| `schedule` | `/siswa/jadwal` | `/pelatih/jadwal` |
| `attendance` | `/siswa/absensi` | `/pelatih/absensi` (check-in coach/official → `/pelatih/absen-masuk`) |
| `leave` | `/siswa/izin` | `/pelatih/izin` |
| `payment` | `/siswa/pembayaran` | `/pelatih/dashboard` |
| `marketplace` | `/siswa/merchandise/pembayaran/{orderId}` atau `/siswa/merchandise/pesanan` | `/pelatih/dashboard` |
| `injury` | `/siswa/cidera/{id}` | `/pelatih/cidera/{id}` |
| `tournament` | `/siswa/turnamen/{slug\|id}` | `/pelatih/dashboard` |
| `report` | `/siswa/raport` | `/pelatih/kelas` |
| `class` | `/siswa/kelas` | `/pelatih/kelas` |
| `team` | `/siswa/tim` | `/pelatih/kelas` |
| `general` | `null` (kartu tidak jadi link) | sama |

Target pengumuman sudah live. Jangan ambil isi artikel dari `notification.body`; detail tetap dari `GET /pwa/announcements/{id}`.

## Kind, ikon, dan badge (siswa + pelatih)

Siswa dan pelatih memakai **catalog + kartu yang sama** (`notifications.catalog.ts` + `NotificationCard`). Ikon/badge mengikuti kind, bukan role.

Kind dideteksi dari `type` / `category` / `kind` / `event` dulu, lalu fallback regex judul+body. Jangan match kata `sakit` sebagai izin — itu bikin absensi ketag Izin.

| Kind | Badge | Ikon | Contoh event |
|---|---|---|---|
| `announcement` | Pengumuman | Megaphone | Pengumuman dipublikasikan |
| `schedule` | Jadwal & Lapangan | CalendarDays | Sesi tambahan, jadwal berubah, sesi dibatalkan |
| `attendance` | Absensi | ClipboardCheck | Absensi siswa, check-in/out coach, check-in/out official |
| `leave` | Izin | FileText | Pengajuan/review/auto-approve siswa, pengajuan/review official |
| `payment` | Keuangan & SPP | CreditCard | Tagihan baru/batal, pembayaran menunggu verifikasi, pembayaran tercatat |
| `marketplace` | Marketplace | ShoppingBag | Pesanan baru, pesanan selesai |
| `injury` | Kesehatan | AlertTriangle | Laporan cedera baru, status cedera diperbarui |
| `general` | Informasi | Bell | Fallback kalau kind tidak ketahuan |

Unread **bukan** teks "Baru"/"New". Cuma **titik sky** di samping waktu. Label waktu (`2 jam lalu`) tetap; titik = belum dibaca, bukan "baru dibuat".

`Lihat detail` hanya tampil kalau `getNotificationHref()` tidak `null`. Kind yang dikenal selalu punya fallback href (mis. marketplace tanpa `order_id` → `/siswa/merchandise/pesanan`).

Body notifikasi boleh HTML dari modul (CKEditor: `p`, `strong`, `em`, `ul`/`ol`). Kartu **tidak** menampilkan tag mentah. `AnnouncementRichText` men-sanitize lalu render format; judul di-strip ke plain text. Official (employee/admin) memakai inbox pelatih yang sama.

## Kartu swipe (`NotificationCard`)

Aturan UX yang sudah dipatok — jangan diubah tanpa alasan:

| State | Kartu | Aksi kiri/kanan |
|---|---|---|
| Diam | putih solid, `rounded-[22px]` | tersembunyi |
| Geser | glass di **kartu saja** (`rgba(255,255,255,0.28)` + blur) | strip **solid** sky / rose |
| Sudut | radius 22px tetap utuh | lebar strip = jarak geser **+ 22px** supaya warna nyelip di bawah radius, tidak ada saku abu |

Detail implementasi:

- Wrapper kartu **tanpa** `overflow-hidden` (itu yang nge-square sudut pas geser).
- Layer aksi: `absolute inset-0 overflow-hidden rounded-[22px]`.
- Icon check/trash **nempel tepi** (kiri untuk read, kanan untuk delete), bukan ikut geser di box `w-44`.
- Animasi Lucide: `components/ui/check.tsx` (path draw + scale 0.5→1), `components/ui/delete.tsx` (pop scale + tutup tempat sampah). Trigger `startAnimation()` saat geser lewat 24px; replay di threshold 88px.
- Item yang sudah dibaca: `dragConstraints.right` diperkecil (36px), geser kiri tetap bisa hapus.
- Jangan bawa lagi SVG `feDisplacementMap` / liquid-glass filter — itu yang nge-warp teks.

Threshold: read `+88`, delete `-88`, flick `680`.

## Filter tabs — `SegmentedTabs`

Reusable di `components/ui/segmented-tabs.tsx`. Dipakai inbox sekarang; **wajib** dipakai lagi di dashboard siswa/pelatih (jadwal, materi, cidera, dll.) supaya filter konsisten.

Bukan kapsul. Default `rounded-md`. Warna **tidak** di-hardcode per brand — page yang set lewat className.

### Props

| Prop | Untuk |
|---|---|
| `value` / `onValueChange` | tab aktif |
| `items` | `{ value, label, icon?, className?, iconClassName? }` |
| `className` | layout root (margin, width) |
| `trackClassName` | background track |
| `indicatorClassName` | pill geser (bg + shadow) |
| `itemClassName` | semua tombol |
| `activeItemClassName` | teks/ikon tab aktif |
| `inactiveItemClassName` | teks/ikon tab nonaktif |
| `iconClassName` | semua ikon |
| `aria-label` | tablist |

Default (kalau page tidak override): track `bg-slate-200/80`, pill putih + shadow slate, teks aktif `text-slate-900`, nonaktif `text-slate-500`.

### Pemakaian di notifikasi (hitam–putih)

Page yang punya warna, **bukan** komponen:

```tsx
// app/siswa/notifikasi/page.tsx  (pelatih sama)
<NotificationInbox
  title={t("student_notif_title")}
  homeHref="/siswa/dashboard"
  tabsTrackClassName="bg-slate-200/80"
  tabsIndicatorClassName="bg-white shadow-[0_1px_3px_rgba(15,23,42,0.08),0_1px_2px_rgba(15,23,42,0.06)]"
  tabsActiveItemClassName="text-slate-900"
  tabsInactiveItemClassName="text-slate-500"
/>
```

`NotificationInbox` hanya meneruskan `tabs*ClassName` ke `SegmentedTabs`.

### Pakai di page lain

```tsx
import { CalendarDays, Inbox, MailCheck } from "lucide-react";
import { SegmentedTabs } from "@/components/ui/segmented-tabs";

<SegmentedTabs
  value={filter}
  onValueChange={setFilter}
  aria-label="Filter jadwal"
  items={[
    { value: "all", label: "Semua", icon: Inbox },
    { value: "weekly", label: "Mingguan", icon: CalendarDays },
    { value: "monthly", label: "Bulanan", icon: MailCheck },
  ]}
/>
```

Warna mengikuti halaman, contoh:

```tsx
// Jadwal siswa (sky)
trackClassName="bg-sky-100/80"
indicatorClassName="bg-white shadow-[0_1px_3px_rgba(14,165,233,0.16)]"
activeItemClassName="text-sky-700"
inactiveItemClassName="text-sky-400"

// Absensi pelatih (blue)
trackClassName="bg-blue-100/80"
indicatorClassName="bg-white shadow-[0_1px_3px_rgba(37,99,235,0.16)]"
activeItemClassName="text-blue-700"
inactiveItemClassName="text-blue-400"

// Pill berwarna (bukan putih)
indicatorClassName="bg-emerald-500 shadow-sm"
activeItemClassName="text-white"
inactiveItemClassName="text-slate-500"
```

`twMerge` di `cn()`: className page menimpa default. Jangan set `rounded-full` kecuali page itu memang minta kapsul. Keyboard: ArrowLeft / ArrowRight.

## Query / cache

`notificationQueryKeys`: `["notifications"]`, `["notifications", "list", status]`, `["notifications", "unread-count"]`.

Mutasi optimistic (mark/delete) patch semua list cache lalu `invalidateQueries` di `onSettled`. Filter `unread` langsung drop item yang baru dibaca.

## Yang belum ada

- Badge unread di dashboard **siswa** (pelatih + dock sudah).
- Endpoint per-role terpisah — tidak perlu, kecuali backend pecah path.

## QA Minimum

1. Login siswa → `/siswa/notifikasi` → list live, tab Semua / Belum dibaca / Sudah dibaca.
2. Tab `rounded-md`, teks aktif hitam, track slate, pill putih bergeser, ikon Inbox / Bell / MailCheck.
3. Unread = titik sky saja, tanpa teks Baru. Geser kanan → strip sky solid, check zoom in-place, titik hilang.
4. Geser kiri → strip rose solid, trash zoom + tutup angkat, kartu hilang.
5. Sudut kartu 22px tetap bulat; tidak ada saku abu di radius kiri/kanan.
6. Diam: kartu putih, bukan glass.
7. Tandai semua / hapus semua (konfirmasi hapus).
8. Infinite scroll sampai `meta.last_page` / `links.next` habis.
9. Ketuk kartu pengumuman → `/siswa/pengumuman/{announcement_id}` (judul “AYIS PILIHAN Terbaik” harus buka artikel yang sama, bukan dashboard).
10. Pesanan selesai → badge Marketplace + tas, **Lihat detail** ke pembayaran/pesanan. Absensi "status sakit" tetap Absensi, bukan Izin.
11. Login pelatih → `/pelatih/notifikasi` UI sama (ikon + titik unread), deep-link prefix `/pelatih`. Bell dashboard pelatih = unread count live.

## Catatan / TODO

- Jangan campur `lib/api/notifications` dengan isi artikel pengumuman.
- Jangan clip kartu swipe dengan parent `overflow-hidden`.
- Jangan animasi Motion spring 3+ keyframe di `delete.tsx` (runtime error). Tween/duration untuk keyframe.
- Saat pasang `SegmentedTabs` di page baru: warna di **page**, bentuk di **komponen**.
