# Brief FE — SSB Binna Banua PWA

**Tanggal:** 19 Agustus 2026  
**Status sprint tiket FE:** selesai (mock, belum Laravel live)

Portal PWA Sekolah Sepak Bola Binna Banua. Mobile-first, multi-tenant via slug `[domain]`. Auth JWT siap diganti ke API Laravel tanpa NextAuth/Clerk.

------==

## Tiket FE (5 item) — selesai 19 Agustus 2026

| Tiket | Status | Keterangan |
|---|---|---|
| Setup Next.js + konfigurasi PWA (manifest, service worker) | Selesai | Manifest, SW, icon, halaman offline, install sheet |
| Halaman login + `POST /auth/login` + penyimpanan token | Selesai (mock) | Form + validasi Zod, token terpisah dari user store |
| Struktur navigasi dasar per role | Selesai | Beranda + dock beda untuk pemain, orang tua, pelatih |
| State management auth + guard route | Selesai | Zustand persist + `AuthGate` |
| Halaman profil dasar (`GET /auth/me`) | Selesai (mock) | Nama/email dari sesi; field lain masih dummy |

---

## Yang sudah jalan di FE

**PWA**
- `app/manifest.ts`, service worker `public/sw.js`, icon dari crest
- Bottom sheet kaca install (auto jika belum standalone), drag-to-close
- Komponen reusable: `GlassBottomSheet`

**Auth (mode mock, default)**
- Login tidak hit Laravel sampai `NEXT_PUBLIC_API_MODE=live`
- Token di `bb.access_token`, user di Zustand (`pwa-user-storage`) tanpa token di object user
- Axios Bearer + interceptor 401
- TanStack Query: `useLogin`, `useMe`
- Guard: dashboard tanpa login → `/auth`

**Akun demo** (password semua `password`)

| Username | Role | Beranda |
|---|---|---|
| `pemain` | student | `/dashboard/siswa` — header navy |
| `orangtua` | parent | `/dashboard/orang-tua` — header teal |
| `pelatih` | teacher | `/dashboard/pelatih` — header hijau |

Banner poster sama (`poster1.jpg`). Dock/menu beda per role. Orang tua tanpa menu Izin; pelatih fokus kelas/absensi.

**Login UI**
- Toggle lihat password (Lucide Animated `eye` / `eye-off`)

---

## Belum (di luar 5 tiket)

1. Push notification foreground + background (masih stub)
2. Integrasi API Laravel live (`POST /auth/login`, `GET /auth/me`)
3. Data halaman absensi, SPP, jadwal, raport, dll. masih dummy

Saat Laravel siap:

```
NEXT_PUBLIC_API_MODE=live
NEXT_PUBLIC_API_BASE_URL=https://api-kamu.id/v1
```

Tidak perlu NextAuth atau Clerk. Laravel keluarkan JWT; FE kirim `Authorization: Bearer`.

---

## Catatan tes

Logout dulu sebelum ganti role. Sesi lama (dummy auto-login) sudah dihapus; wajib login pakai akun demo di atas.
