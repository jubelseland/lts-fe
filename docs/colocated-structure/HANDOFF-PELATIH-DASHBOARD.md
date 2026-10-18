# Handoff Dashboard Pelatih

## Status

Dashboard pelatih sudah dimigrasikan ke colocated structure tanpa mengubah design, markup section, data flow, atau URL route.

Route utama:

`/pelatih/dashboard`

Halaman akun tetap berada di:

`/pelatih/dashboard/akun`

## Struktur saat ini

```text
app/pelatih/dashboard/
├── page.tsx                         # Orchestrator route
├── _components/
│   ├── announcement-preview.tsx     # Preview carousel pengumuman
│   ├── daily-summary.tsx            # Statistik pemain dan kehadiran
│   ├── dashboard-header.tsx         # Profil coach/staff dan notifikasi
│   ├── leave-preview.tsx             # Preview izin siswa
│   ├── material-session-detail.tsx  # Detail materi dari sesi terpilih
│   ├── quick-actions.tsx            # Shortcut absensi, izin, materi, cidera
│   └── schedule-preview.tsx         # Preview dan kalender jadwal
└── _utils/
    ├── dashboard-helpers.ts         # Resolver nama, tim, tanggal, response
    └── types.ts                     # Type private dashboard
```

Folder lama berikut sudah tidak menjadi source dashboard:

`components/features/coach/dashboard/`

## Tanggung jawab `page.tsx`

`app/pelatih/dashboard/page.tsx` sekarang mengatur:

- actor aktif coach atau staff;
- profile coach/staff dan display name;
- unread notification count;
- schedules coach atau sessions employee berdasarkan actor;
- izin siswa dan izin employee;
- daftar cidera dan unread counter;
- squads dan total pemain aktif;
- material session yang sedang dipilih;
- susunan section dashboard dan navigasi.

UI section dipanggil dari import relatif:

```ts
import { DashboardHeader } from "./_components/dashboard-header";
import { QuickActions } from "./_components/quick-actions";
import { DailySummary } from "./_components/daily-summary";
import { SchedulePreview } from "./_components/schedule-preview";
import { LeavePreview } from "./_components/leave-preview";
import { AnnouncementPreview } from "./_components/announcement-preview";
import { MaterialSessionDetail } from "./_components/material-session-detail";
```

## Alur data

### Actor dan profile

`usePwaUserStore()` menentukan actor aktif. Jika actor adalah employee/admin, dashboard masuk mode staff; selain itu memakai mode coach.

- Coach profile: `useCoachProfile({ enabled: !isStaff })`.
- Staff profile: `useStaffOrCoachProfile()`.
- Nama tampilan dan badge: `resolveDashboardName()`, `getCoachAgeGroups()`, dan `getCoachTeamBadges()`.

### Jadwal

- Mode coach memakai `useCoachSchedules()`.
- Mode staff memakai `useEmployeeSessions()`.
- Rentang query adalah hari ini sampai 30 hari ke depan.
- Preview awal mengambil sesi pada tanggal terdekat yang tersedia.
- `SchedulePreview` juga memiliki behavior kalender/detail dan dapat membuka halaman `/pelatih/jadwal` atau material detail.

### Statistik harian

`totalActivePlayers` dihitung dari squads. Resolver mendukung `students_count`, `total_students`, array `students`, atau array `student_ids`.

`presentPlayers` diambil dari attendance sesi hari ini. Status `present`, `hadir`, dan `completed` dihitung sebagai hadir.

Jika data belum tersedia, `DailySummary` masih memiliki fallback tampilan existing `32` pemain aktif dan `27` hadir. Jangan menghapus fallback ini tanpa keputusan produk terpisah karena itu mengubah behavior yang sudah ada.

### Izin dan cidera

- Coach memakai `useCoachStudentLeaves()`.
- Staff memakai `useEmployeeStudentLeaves()`.
- Izin employee diambil melalui `useEmployeeLeaves()`.
- `useUnreadStudentLeavesCount()`, `useUnreadEmployeeLeavesCount()`, dan `useUnreadInjuriesCount()` membentuk badge pending.
- `LeavePreview` menampilkan maksimal dua izin terbaru.

### Pengumuman

`AnnouncementPreview` menggunakan `useAnnouncementCarousel()` untuk loading, error, carousel, swipe, dan pemilihan announcement. Detail dibuka ke `/pelatih/pengumuman/{id}`.

### Materi sesi

Saat user memilih material dari `SchedulePreview`, state `selectedMaterialSession` di `page.tsx` menampilkan `MaterialSessionDetail`. Detail materi diambil melalui `useSessionMaterial()` dan ditampilkan oleh shared `MateriDetailView`.

## Navigasi existing

- Quick action absensi → `/pelatih/absensi`
- Quick action izin → `/pelatih/izin`
- Quick action materi → `/pelatih/materi`
- Quick action cidera → `/pelatih/cidera`
- Notifikasi header → `/pelatih/notifikasi`
- Jadwal → `/pelatih/jadwal`
- Banner → `/pelatih/banner`
- Pengumuman → `/pelatih/pengumuman/{id}`

## Shared dependency yang sengaja tidak dipindah

Beberapa module tetap berada di lokasi global karena dipakai lintas feature:

- `MobileDock` dari `components/layouts/mobile-dock`;
- `HomeBannerCarousel` dari `components/features/student/home-banner-carousel`;
- `MateriDetailView` dari `components/features/materi/materi-detail-view`;
- semua service dan query hook dari `lib/api/`;
- global store dari `store/`.

## Catatan teknis

- `schedule-preview.tsx` masih mengimpor `resolveSquadNameFromId` dari `app/pelatih/jadwal/page`. Ini adalah coupling existing yang belum diubah karena scope migrasi hanya pemindahan struktur. Jika helper tersebut dibutuhkan lintas route, ekstrak ke utility domain yang shared pada pekerjaan terpisah.
- `page.tsx` masih memiliki beberapa `any` dan import tracker yang belum terpakai. Itu technical debt existing, bukan bagian dari pemindahan structure.
- Jangan memindahkan query hook ke `_utils`; query yang dipakai lintas halaman tetap berada di `lib/api/`.
- Jangan mengubah design saat memperbaiki struktur. Perubahan visual harus dibuat sebagai task terpisah.

## Validasi

Validasi setelah migrasi:

- `npm run build` berhasil dan route `/pelatih/dashboard` tetap terdaftar.
- `git diff --check` berhasil.
- Tidak ada reference source ke `components/features/coach/dashboard`.
- Targeted ESLint masih melaporkan `no-explicit-any` dan unused import yang sudah ada pada `page.tsx` serta `schedule-preview.tsx`; build Next tetap berhasil.

## Cara melanjutkan fitur

1. Buka `app/pelatih/dashboard/page.tsx` untuk memahami query dan komposisi section.
2. Tambahkan atau ubah UI private di `app/pelatih/dashboard/_components/`.
3. Tambahkan resolver/helper/type private di `app/pelatih/dashboard/_utils/`.
4. Untuk API atau cache query, ubah module terkait di `lib/api/`, bukan membuat service di folder dashboard.
5. Cari pemakai dengan `rg` sebelum mempromosikan file ke shared folder.
6. Jalankan `npm run build` dan `git diff --check` sebelum handoff berikutnya.
