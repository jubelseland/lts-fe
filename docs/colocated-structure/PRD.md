# PRD — Standardisasi Colocated Structure

## Metadata

- Status: In progress — dashboard siswa dan dashboard pelatih sudah dimigrasikan.
- Scope awal: `app/siswa/dashboard/` dan `app/pelatih/dashboard/`.
- Tipe perubahan: refactor arsitektur dan dokumentasi.
- Perubahan design: tidak termasuk dalam scope.

## Latar belakang

Sebagian UI dashboard pelatih sebelumnya berada di `components/features/coach/dashboard/`, sedangkan route-nya berada di `app/pelatih/dashboard/`. Pemisahan ini membuat developer perlu membuka beberapa lokasi untuk memahami satu halaman. Dashboard siswa sudah memakai pola private `_components` dan `_utils`, sehingga dashboard pelatih perlu mengikuti pola yang sama agar struktur antar-actor konsisten.

## Problem statement

Developer membutuhkan cara yang cepat dan konsisten untuk menemukan komponen, helper, dan type yang hanya dimiliki oleh satu route. Struktur yang tersebar meningkatkan waktu onboarding, memperbesar kemungkinan salah mengubah shared component, dan membuat handoff feature kurang jelas.

## Tujuan

1. Menjadikan folder route sebagai unit ownership untuk kode yang private terhadap route.
2. Memisahkan orchestrator page dari UI section dan utility lokal.
3. Menyamakan pola dashboard siswa dan dashboard pelatih.
4. Mengurangi coupling antara dashboard pelatih dan folder feature global.
5. Mempertahankan design, layout, behavior, data flow, dan URL yang sudah ada.
6. Menyediakan panduan dan handoff yang dapat dipakai untuk feature berikutnya.

## Non-goals

- Redesign dashboard.
- Mengubah endpoint atau kontrak API.
- Mengubah state management atau strategi caching.
- Membuat design system baru.
- Memindahkan component yang memang dipakai lintas route.
- Membersihkan seluruh technical debt yang sudah ada di luar scope pemindahan.

## Keputusan arsitektur

### Struktur route

```text
app/[actor]/[feature]/
├── page.tsx
├── _components/
└── _utils/
```

`page.tsx` bertanggung jawab atas query, state, transformasi data tingkat halaman, dan komposisi section. `_components` bertanggung jawab atas UI private. `_utils` berisi helper, adapter, hook, dan type private.

### Shared code

Code hanya dipromosikan ke `components/` atau `lib/` setelah terbukti dipakai lintas route/actor atau memiliki kontrak reusable yang jelas. Pemindahan ke shared folder tidak dilakukan hanya karena file terlihat umum.

### Import convention

- Private route code: relative import, misalnya `./_components/dashboard-header`.
- Shared application code: alias `@/components/...`, `@/lib/...`, atau `@/store/...`.
- Tidak mengimpor helper dari `page.tsx` route lain.

## Acceptance criteria

### Struktur

- [x] Dashboard siswa memiliki `_components` dan `_utils`.
- [x] Dashboard pelatih memiliki `_components` dan `_utils`.
- [x] Komponen khusus coach dashboard tidak lagi berada di `components/features/coach/dashboard/`.
- [x] `page.tsx` dashboard pelatih mengimpor component dan utility private dari folder lokal.
- [x] Tidak ada reference source ke path lama `components/features/coach/dashboard`.

### Behavior

- [x] Route `/siswa/dashboard` tetap tersedia.
- [x] Route `/pelatih/dashboard` tetap tersedia.
- [x] Navigasi, query, state, dan conditional staff/coach tetap dipertahankan.
- [x] Design dan className section tidak diubah sebagai bagian dari migrasi.

### Quality

- [x] `npm run build` berhasil.
- [x] `git diff --check` berhasil.
- [x] Handoff dashboard siswa tersedia.
- [x] Handoff dashboard pelatih tersedia.
- [x] Panduan struktur dan alasan arsitektur tersedia di `docs/colocated-structure/`.

## Deliverables

- `docs/colocated-structure/README.md` — aturan dan panduan implementasi.
- `docs/colocated-structure/PRD.md` — requirement dan acceptance criteria.
- `docs/colocated-structure/HANDOFF-PELATIH-DASHBOARD.md` — handoff implementasi coach dashboard.
- `app/siswa/dashboard/` — reference implementation student dashboard.
- `app/pelatih/dashboard/` — reference implementation coach dashboard.

## Rollout plan

### Phase 1 — Reference

Gunakan dashboard siswa dan pelatih sebagai reference untuk pola route-local component dan utility.

### Phase 2 — New features

Semua feature baru yang private terhadap route langsung dibuat di `_components` dan `_utils` sejak awal.

### Phase 3 — Incremental migration

Feature lama dipindahkan hanya setelah dependency-nya diaudit dengan `rg`. Migrasi dilakukan per feature, tidak melalui perubahan massal yang sulit direview.

## Risiko dan mitigasi

| Risiko | Mitigasi |
|---|---|
| File ternyata dipakai route lain | Cari seluruh reference sebelum memindahkan. |
| Relative import salah | Jalankan TypeScript dan build setelah update import. |
| Shared component terduplikasi | Pertahankan di `components/` jika dipakai lintas route. |
| Refactor ikut mengubah design | Review diff untuk memastikan perubahan hanya path/import. |
| Handoff tidak mengikuti source terbaru | Perbarui handoff setiap ada perubahan kontrak data atau struktur. |

## Definition of done

Migrasi colocated dianggap selesai apabila struktur private sudah berada di folder route, source lama tidak lagi direferensikan, behavior route tetap berjalan, build berhasil, dan dokumentasi handoff tersedia untuk developer berikutnya.
