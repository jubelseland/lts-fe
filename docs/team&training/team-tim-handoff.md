# Tim & Training / Skuad — Audit & Handoff

**Tanggal:** 2026-09-10  
**Status:** Live API. Banner tim/pelatih + roster siswa. Mock hanya fallback flag.  
**Scope:** PWA Siswa — 1 seat skuad, nama tim, pelatih, roster + highlight pemain yang login

---

## 1) Ringkas

Modul **Tim & Training** (`/siswa/tim`) tidak pakai 2 tab. Siswa punya **1 seat skuad**. Data pecah 2 endpoint:

1. Banner amber: **nama tim** + pelatih dari `GET /api/v1/pwa/student/team`.
2. Daftar pemain dari `GET /api/v1/pwa/student/team/students` (nama + foto).
3. Baris akun login dipin ke atas, kartu kuning, badge **Kamu**.
4. Badge **C** / posisi / nomor punggung hanya tampil kalau BE kirim field itu.

Flag live:

- `TEAM_API_ENABLED = true` di `lib/api/teams/teams.service.ts`
- `SQUAD_API_ENABLED = true` di `lib/api/squads/squads.service.ts`

Tidak ada halaman pelatih untuk modul ini. Menu entry tetap label “Tim & Training” di Lainnya.

---

## 2) Route & File

| Route | File | Deskripsi |
|---|---|---|
| `/siswa/tim` | `app/siswa/tim/page.tsx` | 1 seat skuad: banner tim/pelatih + roster |
| Entry siswa | `app/siswa/lainnya/page.tsx` | Menu “Tim & Training” → `/siswa/tim` |
| Label menu | `lib/i18n/dictionaries/student/dashboard.ts` | `dash_menu_team` |

### Domain layer — tim (banner)

| File | Peran |
|---|---|
| `lib/api/teams/teams.schemas.ts` | Zod UI (`StudentTeam`) + payload live (`coach_assignments`) |
| `lib/api/teams/teams.catalog.ts` | `normalizeStudentTeam`, `pickTeamCoach`, roster helpers |
| `lib/api/teams/teams.mock.ts` | Skuad dummy KU-15 (hanya jika flag dimatikan) |
| `lib/api/teams/teams.service.ts` | Mock ↔ API (`TEAM_API_ENABLED`) |
| `lib/api/teams/use-teams.ts` | `useStudentTeam` + query key `["teams","mine",userId]` |

### Domain layer — roster siswa

| File | Peran |
|---|---|
| `lib/api/squads/squads.schemas.ts` | Zod list siswa (`id` opsional — live kadang hanya `name` + `photo_path`) |
| `lib/api/squads/squads.catalog.ts` | `getSquadStudentKey`, `getSquadStudentPhoto` |
| `lib/api/squads/squads.mock.ts` | Dummy roster (hanya jika flag dimatikan) |
| `lib/api/squads/squads.service.ts` | Mock ↔ API (`SQUAD_API_ENABLED`) |
| `lib/api/squads/use-squads.ts` | `useSquadStudents` + query key `["squads","students","mine"]` |

### UI / kartu

| File | Peran |
|---|---|
| `components/cards/TeamPlayerCard.tsx` | Kartu pemain; `isCurrent` → highlight + badge Kamu; foto dari `photo_url` |

### i18n

| File | Peran |
|---|---|
| `lib/i18n/dictionaries/student/tim.ts` | Keys `student_team_*` |
| `lib/i18n/dictionaries.ts` | Wiring `studentTimDict` (sudah ada) |

Keys tab lama (`student_team_main`, `student_team_training`, dll.) **sudah dihapus**.

---

## 3) Alur Siswa

1. Lainnya → Tim & Training → `/siswa/tim`.
2. Loading tim: skeleton banner + 4 kartu.
3. Ada tim: banner nama + pelatih; roster fetch terpisah (skeleton list + count `…` selama loading).
4. Tidak ada tim / error tim (`data: null` atau query error): empty state “belum terdaftar”.
5. Roster kosong: empty state di bawah banner.
6. Back: `router.back()`.

Highlight “kamu” dicocokkan berurutan:

1. `player.is_me === true` (backend / mock)
2. `player.id` atau `player.student_id` vs `user.id` / `profiles.student.id`
3. Nama (exact atau prefix: `"Cristiano Messi"` ↔ `"Cristiano"`)

Nama matching pakai `profiles.student.name` dulu, baru `user.name`. Fallback sesi kosong: `id: "siswa-local"`, `name: "Imanda"`.

Live roster **tidak** menyisipkan baris dummy. Kalau nama login tidak ketemu di list, tidak ada badge Kamu.

---

## 4) Model Data (UI)

FE menormalisasi payload Laravel ke model ini sebelum render:

```ts
TeamCoach {
  id?, name, role?, photo_url?
}

TeamPlayer {
  id, student_id?, name, position?, number?,
  is_captain, is_me, photo_url?
}

StudentTeam {
  id, name, age_class?, description?,
  coach?, coach_name?,   // coach.name menang vs coach_name
  players[]              // live: biasanya [] — roster dari squads
}
```

Mapping pelatih dari `coach_assignments`:

1. Kalau ada `coach.name` datar, pakai itu.
2. Else assignment aktif hari ini (`starts_at` ≤ today ≤ `ends_at`).
3. Else assignment terbaru by `starts_at`.
4. Prefer `assignment_type_code === "head"`.
5. Nama: `coach_profile.employee.full_name`. Role: `assignment_type`.

`age_class` badge hanya tampil kalau BE kirim label (`age_class` string / `{ name, code }`). UUID `age_class_id` **tidak** ditampilkan.

Roster live di-map via `toTeamPlayerFromSquad`: `photo_path` → `photo_url`. `id` fallback `user_id` atau `name-index` karena list live sering tanpa `id`.

Mock (flag off) default:

- Tim: **Binna Banua KU-15** (`age_class: "KU-15"`)
- Pelatih: **Budi Santosa** / Pelatih Kepala
- Roster 7 dummy (Andik kapten #10, …) + 1 baris user login jika belum ada

---

## 5) Kontrak API (live)

Auth: Bearer JWT (`bb.access_token`) via `fetchApi` `requireAuth`. Path primer `/api/v1/...`, fallback `/pwa/...`.

### Banner — `GET /api/v1/pwa/student/team`

Flag: `TEAM_API_ENABLED`. Satu seat per siswa. `data` = tim + `coach_assignments`, atau `null` jika belum assigned.

Contoh `data` live:

```json
{
  "id": "01a06feb-77ad-72a8-a796-d6f7be418e4f",
  "tenant_id": "01a0656d-f897-72d0-b705-073b609004e0",
  "age_class_id": "01a06feb-3b04-7334-ae8d-b678ed011abd",
  "name": "Tim Utama",
  "is_active": true,
  "coach_assignments": [
    {
      "id": "01a07b45-457b-724a-9c08-bf9b1b9f96e6",
      "assignment_type": "Pelatih utama",
      "assignment_type_code": "head",
      "starts_at": "2026-09-07",
      "ends_at": "2026-09-08",
      "coach_profile": {
        "id": "01a0656d-fa96-7174-987b-863349d07b80",
        "photo_path": null,
        "employee": {
          "full_name": "Bojan Hodak",
          "photo_path": null
        }
      }
    }
  ]
}
```

`normalizeStudentTeam()` meratakan ini ke `StudentTeam` (nama **Tim Utama**, pelatih **Bojan Hodak** / **Pelatih utama**).

### Roster — `GET /api/v1/pwa/student/team/students`

Flag: `SQUAD_API_ENABLED`. Dipanggil hanya jika tim sudah ada (`useSquadStudents(Boolean(team))`).

Contoh `data` live:

```json
[
  {
    "name": "Benzema",
    "photo_path": "https://....r2.cloudflarestorage.com/...webp?X-Amz-..."
  },
  {
    "name": "Cristiano Messi",
    "photo_path": "https://....r2.cloudflarestorage.com/...webp?X-Amz-..."
  },
  {
    "name": "Haris Riyoni",
    "photo_path": null
  }
]
```

`photo_path` signed URL dipakai langsung. `null` → icon placeholder.

Schemas pakai `.passthrough()` — field extra dari Laravel tidak merusak parse.

Kalau BE nanti kirim `id`, `position`, `is_captain`, `is_me`, `age_class` label: UI sudah siap, tidak perlu redesign.

---

## 6) React Query

```ts
teamQueryKeys = {
  all: ["teams"],
  mine: (userId) => ["teams", "mine", userId || "anon"],
}

useStudentTeam(currentUser?: { id?, name? })

squadQueryKeys = {
  all: ["squads"],
  students: ["squads", "students", "mine"],
}

useSquadStudents(enabled = true)
```

Read-only (belum ada mutation). Roster query `enabled` setelah tim sukses.

---

## 7) Yang Sudah Aman

- Tab Tim Utama / Tim Training dihapus → 1 seat.
- Banner live: nama tim + `Pelatih utama · Bojan Hodak` dari `coach_assignments`.
- Multi-assignment: pilih yang aktif / terbaru / `head`.
- Roster live: nama + foto; count `N Pemain`.
- Highlight pemain login: pin atas, `bg-amber-50`, border amber, badge **Kamu**.
- Empty + loading skeleton (tim dulu, lalu list).
- Error tim → empty state, bukan crash parse.
- i18n id/en.
- Schema siswa tanpa `id` tidak gagal parse.

---

## 8) Yang Belum / TODO

- BE belum kirim label `age_class` (hanya `age_class_id`) → badge KU disembunyikan.
- Roster live belum kirim `id`, `position`, `number`, `is_captain`, `is_me`.
- Foto pelatih: field ada, live `photo_path: null`; banner tidak render foto pelatih.
- Halaman pelatih (kelola roster) **tidak ada** di PWA ini.
- `dash_menu_team` masih “Tim & Training” — ganti ke “Tim” kalau produk mau.
- QA: siswa tanpa skuad (`data: null`); signed URL foto kadaluarsa (TTL ~600s).

---

## 9) Cara Lanjut (handoff)

```bash
# Dev
bun dev

# Flag live
# lib/api/teams/teams.service.ts → TEAM_API_ENABLED = true
# lib/api/squads/squads.service.ts → SQUAD_API_ENABLED = true
# NEXT_PUBLIC_API_BASE_URL=https://staging-ssb.jubelse.com
```

QA cepat (live):

1. Login siswa → Lainnya → Tim & Training.
2. Banner: **Tim Utama** + **Pelatih utama · Bojan Hodak** (bukan mock Budi / KU-15).
3. List: Benzema, Cristiano Messi, Haris Riyoni; yang login dapat badge **Kamu** (match nama).
4. Foto tampil jika `photo_path` ada; Haris (`null`) placeholder.
5. Tidak ada tab Tim Utama/Training. Badge **C** / posisi tidak muncul sampai BE kirim field.

Modul terkait: **Materi jadwal siswa** — `docs/materi-jadwal-handoff.md`.

---

## 10) File Sentuh Sprint Ini

```
app/siswa/tim/page.tsx
components/cards/TeamPlayerCard.tsx
lib/api/teams/teams.schemas.ts
lib/api/teams/teams.catalog.ts
lib/api/teams/teams.mock.ts
lib/api/teams/teams.service.ts
lib/api/teams/use-teams.ts
lib/api/squads/squads.schemas.ts
lib/api/squads/squads.catalog.ts
lib/api/squads/squads.service.ts
lib/api/squads/use-squads.ts
lib/i18n/dictionaries/student/tim.ts
docs/team-tim-handoff.md
```

Entry Lainnya / `dash_menu_team` **tidak diubah** (hanya route yang sudah ada).

---

> Visual: mobile PWA `bg-slate-50`, banner amber `from-amber-500 to-yellow-600`, kartu `rounded-2xl`. Jangan redesign aesthetic baru. Handoff modul lain: `docs/cidera/HANDOFF.md`, `docs/attendance-scan-handoff.md`, `docs/merchandise-handoff.md`.
