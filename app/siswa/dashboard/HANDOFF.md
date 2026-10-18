# Handoff Dashboard Siswa

## Status

Dashboard siswa sudah dipisah menjadi page orchestrator, komponen colocated, dan utility lokal. Route utama:

`/siswa/dashboard`

Dashboard akun tetap berada di:

`/siswa/dashboard/akun`

## Struktur

```text
app/siswa/dashboard/
├── page.tsx                         # Orchestrator data dan navigasi
├── HANDOFF.md                       # Dokumen handoff ini
├── _components/
│   ├── dashboard-header.tsx         # Logo SSB, user, CTA premium, banner slot
│   ├── dashboard-header.module.css  # Ambient aurora background
│   ├── dashboard-summary.tsx        # Attendance + total tunggakan SPP
│   ├── dashboard-summary.module.css # Progress shimmer
│   ├── dashboard-menu.tsx           # Grid menu utama
│   ├── dashboard-announcement.tsx   # Pengumuman terbaru
│   └── dashboard-schedule.tsx       # Maksimal dua jadwal terdekat
└── _utils/
    ├── attendance-summary.ts        # Normalisasi response summary attendance
    └── use-count-up.ts               # Animasi angka berbasis requestAnimationFrame
```

## Alur data

`page.tsx` hanya menggabungkan data dan meneruskannya ke komponen:

- Profil SSB: `useSsbProfile()` dari `lib/api/home/use-home.ts`.
- User/avatar: `usePwaUserStore()` dan `resolveAvatarUrl()`.
- Banner: `HomeBannerCarousel` dari `components/features/student/home-banner-carousel.tsx`.
- Attendance: `useStudentAttendanceSummary({ month, year })` → `studentsService.getStudentAttendanceSummary()` → `getStudentAttendanceSummaryView()`.
- Payment: `useStudentPayments()` → `paymentsService.listMine()` → jumlah seluruh `pending` dihitung dengan `sumPendingAmount()`.
- Jadwal: `useStudentSessions()` difilter ke sesi mendatang, lalu diambil maksimal dua sesi.
- Nama pelatih: dibuat dari `useStudentTeam()` melalui `createStudentCoachNameMap()`.
- Pengumuman: `useAnnouncementCarousel()`, difilter berdasarkan actor aktif dan masa tayang, diurutkan terbaru, lalu ditampilkan sebagai carousel swipe/autoplay.

### Attendance

Endpoint backend yang dipakai:

`GET /api/v1/pwa/student/attendance/summary?month={month}&year={year}`

Adapter menerima beberapa kemungkinan nama field percentage (`percentage`, `percentage_value`, `attendance_percentage`, `attendance_rate`, `rate`) dan fallback menghitung `attended / eligible * 100`. Nilai akhirnya di-clamp `0–100` dan dibulatkan ke bilangan bulat, sehingga `100.0%` ditampilkan sebagai `100%`.

### Payment

Sumber total summary bukan hardcode di component. Nilai dihitung dari semua tagihan pending:

`sumPendingAmount(paymentsResponse.pending)`

Format tampilan:

- Di bawah `Rp 1.000.000`: nominal penuh, contoh `Rp 350.000`.
- Mulai `Rp 1.000.000`: format compact Indonesia, contoh `Rp 1,7 jt`, `Rp 350 jt`, atau `Rp 1,2 M`.

Saat ini `PAYMENT_API_ENABLED` di `lib/api/payments/payments.service.ts` masih `false`, sehingga dashboard memakai `lib/api/payments/payments.mock.ts`. Mock aktif saat ini berjumlah `Rp 1.700.900` dari dua bill dan ditampilkan sebagai `Rp 1,7 jt`.

Query payment melakukan refetch saat mount, ketika window focus, dan polling setiap lima detik selama tab aktif. Ini adalah polling, bukan realtime WebSocket.

## Behavior UI

- Summary dibuat compact dengan dua kolom dan ikon Lucide kecil.
- Klik kolom attendance menuju `/siswa/absensi`.
- Klik kolom payment menuju `/siswa/pembayaran`.
- Count-up attendance dan payment berdurasi sekitar `900ms`.
- Count-up diulang saat pathname berubah, termasuk alur dashboard → halaman lain → dashboard.
- Hook count-up menyimpan nilai frame terakhir di `valueRef` agar animasi tidak dilewati oleh React Strict Mode di development.
- Progress attendance memiliki shimmer loop.
- Header memiliki tiga layer ambient: dua glow orb dan satu diagonal light sweep.
- Semua layer dekoratif memakai `pointer-events: none` dan dimatikan animasinya saat `prefers-reduced-motion: reduce`.
- Header menggunakan `next/image`; tidak ada penggunaan `<img>` di flow dashboard yang sudah diaudit.

## Navigasi yang perlu diperhatikan

Menu saat ini didefinisikan di `dashboard-menu.tsx`. Beberapa path utama:

`/siswa/absensi`, `/siswa/izin`, `/siswa/pembayaran`, `/siswa/turnamen`, `/siswa/raport`, `/siswa/kelas`, `/siswa/merchandise`, `/siswa/lainnya`.

CTA `Utama >` di header mengarah ke `/siswa/premium`, tetapi route tersebut belum terlihat di `app/siswa/`. Saat fitur premium dibuat, pastikan route ini tersedia atau ubah target navigasinya.

## Testing terakhir

Sudah diverifikasi:

- `npx eslint app/siswa/dashboard/_components/dashboard-header.tsx app/siswa/dashboard/_utils/use-count-up.ts app/siswa/dashboard/_components/dashboard-summary.tsx app/siswa/dashboard/page.tsx`
- `npx tsc --noEmit --incremental false`
- `npm run build`
- `git diff --check`
- `GET http://localhost:3000/siswa/dashboard` menghasilkan `200`.

## Catatan saat melanjutkan fitur

- Jangan memakai `git reset --hard` atau checkout massal; workspace memiliki perubahan user yang belum di-commit.
- Jika payment backend sudah siap, ubah `PAYMENT_API_ENABLED` menjadi `true`, pastikan contract endpoint sesuai komentar di `payments.service.ts`, lalu hapus atau pertahankan mock hanya untuk fallback development.
- Jika payment ditambahkan dari halaman lain dan ingin langsung mengubah summary tanpa menunggu polling, panggil `queryClient.invalidateQueries({ queryKey: paymentQueryKeys.all })` setelah mutation berhasil.
- Jika mengubah layout summary, pertahankan `min-w-0`, `truncate`, dan format compact agar nominal panjang tidak merusak lebar card mobile.
- Jika menambah animasi, pertahankan reduced-motion fallback dan gunakan `transform`/`opacity` untuk elemen bergerak.
