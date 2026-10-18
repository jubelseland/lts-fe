# Class — Technical Handoff

**Terakhir diperbarui:** 11 September 2026  
**Scope:** PWA siswa `/siswa/kelas`  
**Status integrasi:** live API. Satu siswa = satu kelas aktif.  
**Tidak ada** halaman pelatih yang memakai kontrak ini. `/pelatih/kelas` masih dummy accordion.

Modul ini memakai layer tim yang sama dengan `/siswa/tim`. Kelas menampilkan **identitas kelas + jajaran pelatih**. Skuad menampilkan **roster pemain**.

## Ringkasan

Alur siswa saat ini:

1. Dashboard → Kelas → `/siswa/kelas`.
2. Halaman mengambil tim milik siswa yang login dari `GET /api/v1/pwa/student/team`.
3. Kartu ringkasan menampilkan nama tim, tab kelompok umur, jumlah pelatih, dan jumlah siswa.
4. `coach_assignments` di-deduplikasi jadi daftar pelatih (satu orang satu kartu).
5. Ketuk pelatih membuka bottom sheet profil (foto, lisensi, masa tugas).
6. Roster `GET /api/v1/pwa/student/team/students` dipakai hanya untuk hitungan + preview avatar. Daftar lengkap ada di `/siswa/tim`.
7. `data: null`, 404, atau payload kosong → empty state **Belum masuk kelas**, bukan error merah.

Dummy angkatan 2018/2016/2014 sudah dihapus dari halaman siswa.

## Route

| Route | Implementasi | Sumber data |
|---|---|---|
| `/siswa/kelas` | `app/siswa/kelas/page.tsx` | GET tim siswa + GET siswa dalam tim |
| `/siswa/tim` | `app/siswa/tim/page.tsx` | Endpoint yang sama, fokus roster |
| `/pelatih/kelas` | `app/pelatih/kelas/page.tsx` | Dummy lokal, bukan API ini |

Entry siswa: `app/siswa/dashboard/page.tsx` dan dock `kelas` → `/siswa/kelas`.

## Kontrak API Siswa

```text
GET /api/v1/pwa/student/team
GET /api/v1/pwa/student/team/students

Authorization: Bearer <token>
```

Path primer `/api/v1/...`. Service punya fallback `/pwa/...` jika path primer gagal.

Flag live:

- `TEAM_API_ENABLED = true` di `lib/api/teams/teams.service.ts`
- `SQUAD_API_ENABLED = true` di `lib/api/squads/squads.service.ts`

Mock hanya dipakai jika flag dimatikan.

### GET tim — kelas aktif

Satu objek, bukan list. `data` = tim + `coach_assignments`, atau `null` jika siswa belum terdaftar.

Contoh envelope:

```json
{
  "success": true,
  "message": "Data tim siswa berhasil diambil",
  "data": {
    "id": "01a06feb-77ad-72a8-a796-d6f7be418e4f",
    "tenant_id": "01a0656d-f897-72d0-b705-073b609004e0",
    "age_class_id": "01a06feb-3b04-7334-ae8d-b678ed011abd",
    "name": "Tim Utama",
    "is_active": true,
    "coach_assignments": []
  },
  "meta": null
}
```

`age_class_id` UUID **tidak** ditampilkan. Label umur diambil berurutan dari:

1. `age_class` string atau `{ name, code }` jika bukan UUID;
2. `coach_assignments[].coach_profile.teams[].age_class.name`.

`"U 13"` dinormalisasi ke `U-13`.

### GET siswa dalam tim — hitungan & preview

Dipanggil hanya jika tim sudah ada (`useSquadStudents(Boolean(team))`). Dipakai untuk:

- angka `N siswa` di kartu ringkasan;
- 4 avatar pertama di baris **Teman sekelas**.

Roster penuh tetap di `/siswa/tim`.

## Empty vs error

Jangan tampilkan error merah untuk siswa yang belum punya kelas.

| Kondisi | Tampilan |
|---|---|
| Loading | Skeleton |
| `data: null`, `{}`, body kosong, atau HTTP 404/204 | Empty: **Belum masuk kelas** + tombol kembali ke beranda |
| Tim ada, `coach_assignments` kosong | Kartu kelas tetap tampil; jajaran pelatih empty |
| Gagal jaringan / 5xx | Error: **Kelas tidak dapat dimuat** + **Coba lagi** |

`normalizeStudentTeam()` memakai `safeParse`. Payload tanpa `id` dan `name` dianggap belum terdaftar.

## Aturan Pelatih

Jangan render `coach_assignments` mentah. Satu pelatih bisa muncul berkali-kali dengan rentang tanggal berbeda.

`getTeamStaffFromAssignments()`:

1. Buang assignment tanpa `coach_profile.employee.full_name`.
2. Dedup by `coach_profile_id` → `coach_profile.id` → `employee.id` → nama.
3. Kalau bentrok, pilih yang aktif hari ini; kalau sama, `starts_at` terbaru.
4. Urutkan `head` dulu, lalu asisten/kiper, lalu nama.

Assignment aktif:

- tanpa `starts_at` dan `ends_at` → dianggap aktif;
- `starts_at ≤ hari ini ≤ ends_at` (kalau `ends_at` kosong, pakai `starts_at` sebagai batas).

Kalau semua rentang sudah lewat, pelatih tetap ditampilkan (fallback assignment terbaru). Jangan kosongkan jajaran hanya karena tanggal seed sudah kadaluarsa.

Foto pelatih: `coach_profile.photo_path` dulu, lalu `employee.photo_path`. Signed URL dipakai langsung. Gagal load → inisial.

## Model UI

Setelah `normalizeStudentTeam()`:

```ts
StudentTeam {
  id, name, age_class?, description?, is_active?,
  coach?, coach_name?,
  staff: TeamStaff[],
  players[]
}

TeamStaff {
  id, profileId?, employeeId?,
  name, role, roleCode?,
  photoUrl?, licenseNumber?,
  startsAt?, endsAt?,
  isActive
}
```

`/siswa/tim` tetap memakai `coach` (satu pelatih utama). `/siswa/kelas` memakai `staff` (daftar unik).

## State

### TanStack Query

```ts
teamQueryKeys = {
  all: ["teams"],
  mine: (userId) => ["teams", "mine", userId || "current"],
}

useStudentTeam({ id: userId })

squadQueryKeys = {
  all: ["squads"],
  students: ["squads", "students", "mine"],
}

useSquadStudents(enabled)
```

Read-only. Tidak ada mutation di modul kelas.

### Zustand

`store/class-ui-store.ts` menyimpan `selectedStaffId` untuk bottom sheet pelatih. Ditutup saat unmount halaman.

### Zod

`lib/api/teams/teams.schemas.ts` memvalidasi envelope live (`studentTeamApiResponseSchema`) dan model UI (`studentTeamSchema`). `.passthrough()` supaya field extra Laravel tidak merusak parse.

## File Utama

```text
app/siswa/kelas/page.tsx
app/siswa/kelas/_components/class-hero-card.tsx
app/siswa/kelas/_components/class-status-card.tsx
app/siswa/kelas/_components/staff-card.tsx
app/siswa/kelas/_components/staff-detail-sheet.tsx
store/class-ui-store.ts
lib/api/teams/teams.schemas.ts
lib/api/teams/teams.catalog.ts
lib/api/teams/teams.service.ts
lib/api/teams/use-teams.ts
lib/api/squads/squads.service.ts
lib/api/squads/use-squads.ts
lib/i18n/dictionaries/student/kelas.ts
```

`components/cards/KelasCard.tsx` **tidak dipakai** halaman siswa. Masih dipakai `/pelatih/kelas` (dummy). Jangan dihidupkan kembali di siswa.

## UI

Kartu ringkasan: kartu putih, nama tim sebagai judul, tab `U-13` biru akademi di sudut kanan atas, baris `N pelatih` / `N siswa`.

Sheet pelatih memakai `components/ui/bottom-sheet.tsx`.

## QA Minimum

1. Login siswa → `/siswa/kelas`.
2. Pastikan GET `/api/v1/pwa/student/team` terpanggil (auth Bearer).
3. Kartu menampilkan nama tim live (contoh **Tim Utama**), bukan Angkatan 2014 dummy.
4. Tab umur tampil **U-13** jika BE kirim `U 13` di nested `teams[].age_class`.
5. Beberapa assignment pelatih yang sama → satu kartu.
6. Ketuk pelatih → sheet: nama, peran, lisensi, masa tugas.
7. GET `/api/v1/pwa/student/team/students` terpanggil setelah tim ada.
8. **Lihat skuad** membuka `/siswa/tim` dan roster masih jalan.
9. Siswa tanpa tim (`data: null`) → “Belum masuk kelas”.
10. Error jaringan → “Kelas tidak dapat dimuat” + **Coba lagi**.

## Catatan / TODO

- `/pelatih/kelas` belum dihubungkan ke API.
- `age_class` di root tim sering hanya UUID; label umur andalan nested `coach_profile.teams`.
- Signed URL foto pelatih/siswa TTL pendek (~600s). Gagal load sudah ada fallback inisial.
- Handoff skuad terkait: `docs/team-tim-handoff.md`.
