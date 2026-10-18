# Materi Jadwal Latihan Siswa — Handoff

**Tanggal:** 2026-09-09  
**Status:** UI + domain layer. Data dari API sesi saja — tidak overlay dummy drill. Deskripsi siap HTML CKEditor.  
**Scope:** PWA Siswa — klik materi di kartu sesi `/siswa/jadwal` → halaman detail (sasaran, drill, peralatan)

---

## 1) Ringkas

Judul **Materi** di kartu sesi sekarang tombol. Klik → view **Detail Materi** (header + back, calendar disembunyikan).

Data:

1. List sesi tetap `GET /api/v1/pwa/student/sessions` (sudah ada).
2. Detail materi: `GET /api/v1/pwa/student/sessions/:id` (`MATERI_API_ENABLED = true`).
3. Kalau BE hanya isi catatan `"test"` / judul tanpa rincian: tampil judul + empty state, **bukan** dummy drill.
4. Request gagal: judul dari list, body kosong.
5. Deskripsi/notes HTML (CKEditor) di-render di kotak fleksibel: `p`, `ul/ol`, `strong`, heading, gambar, tabel.

Badge KU memakai icon Lucide `Users` (bukan emoji).

---

## 2) Route & File

| Route | File | Deskripsi |
|---|---|---|
| `/siswa/jadwal` | `app/siswa/jadwal/page.tsx` | Kartu sesi + view detail materi |

### Domain layer

| File | Peran |
|---|---|
| `lib/api/materials/materials.schemas.ts` | Zod: material + response |
| `lib/api/materials/materials.catalog.ts` | Parse field materi dari payload sesi |
| `lib/api/materials/materials.mock.ts` | Rincian dummy in-memory |
| `lib/api/materials/materials.service.ts` | Mock ↔ API (`MATERI_API_ENABLED`) |
| `lib/api/materials/use-materials.ts` | `useSessionMaterial` |

### i18n

| File | Peran |
|---|---|
| `lib/i18n/dictionaries/student/jadwal.ts` | Keys `student_schedule_*` |
| `lib/i18n/dictionaries.ts` | Wiring `studentJadwalDict` |

---

## 3) Alur Siswa

1. Jadwal → kartu sesi → ketuk judul materi (underline + chevron).
2. Loading skeleton, lalu kartu judul + meta sesi. Rincian hanya jika API kirim description/steps/equipment.
3. Back di header kembali ke daftar jadwal.

Materi `"-"` tidak bisa diklik.

---

## 4) Model Data

```ts
TrainingMaterial {
  id, session_id, title,
  description?, objective?, focus?,
  duration_minutes?,
  steps: string[],
  equipment?: string[],
  notes?
}
```

Parser baca nested `training_material` / `material` / `materi` / `module` / `syllabus`, plus field datar (`training_focus`, `notes`, `drills`, `steps`, …). `.passthrough()`.

---

## 5) Kontrak API

Flag: `lib/api/materials/materials.service.ts` → `MATERI_API_ENABLED`.

```
GET /api/v1/pwa/student/sessions/:id
Auth: Bearer JWT via fetchApi requireAuth
```

BE kirim `description` / `notes` (plain atau HTML CKEditor), opsional `steps` + `equipment`.
Kalau belum ada rincian, FE tampilkan empty state — tidak mengisi dummy.

Paksa mock lokal: set flag `false` (hanya untuk demo offline).

---

## 6) React Query

```ts
materialQueryKeys = {
  all: ["materials"],
  session: (id) => ["materials", "session", id],
}

useSessionMaterial(sessionId, { title })
```

Enabled hanya jika ada `sessionId`.

---

## 7) File Sentuh Sprint Ini

```
app/siswa/jadwal/page.tsx
lib/api/materials/materials.schemas.ts
lib/api/materials/materials.catalog.ts
lib/api/materials/materials.mock.ts
lib/api/materials/materials.service.ts
lib/api/materials/use-materials.ts
lib/i18n/dictionaries/student/jadwal.ts
lib/i18n/dictionaries.ts
docs/materi-jadwal-handoff.md
```

Tidak menyentuh cidera, scan QR, calendar/date-picker, atau modul tim.

---

## 8) Yang Belum / TODO

- BE ganti field Materi/Catatan jadi CKEditor; kirim HTML di `notes` atau `description`.
- Endpoint khusus `/sessions/:id/material` jika BE pecah resource (tinggal ganti path di service).
- i18n kalender (Mingguan/Bulanan) masih hardcoded ID di page.

---

## 9) Cara Lanjut

```bash
bun dev --port=3001
# Flip mock: lib/api/materials/materials.service.ts → MATERI_API_ENABLED = false
```

QA cepat:

1. Login siswa → `/siswa/jadwal`.
2. Badge KU = icon people, bukan emoji.
3. Ketuk **Materi: …** → judul dari API; rincian hanya jika BE sudah isi. `"test"` di catatan = judul, bukan dummy FE.
4. Back kembali ke daftar sesi.

Chat berikutnya: attach `docs/materi-jadwal-handoff.md`.

---

> Visual: tetap mobile PWA `bg-slate-50`, kartu `rounded-3xl`, dock. Jangan redesign. Handoff lain: `docs/team-tim-handoff.md`, `docs/cidera/HANDOFF.md`.
