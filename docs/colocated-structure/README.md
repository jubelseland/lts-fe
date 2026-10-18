# Panduan Colocated Structure

## Ringkasan

Colocated structure berarti kode yang hanya dipakai oleh satu route atau satu feature ditempatkan sedekat mungkin dengan route/feature tersebut. Tujuannya adalah membuat ownership, dependency, dan perubahan lebih mudah dilacak tanpa mengubah design atau behavior aplikasi.

Implementasi yang sudah mengikuti pola ini:

- `app/siswa/dashboard/`
- `app/siswa/absensi/`
- `app/siswa/scan-qr/`
- `app/pelatih/dashboard/`

## Struktur standar

```text
app/
└── [actor]/
    └── [feature]/
        ├── page.tsx                 # Orchestrator route
        ├── _components/             # UI private untuk feature ini
        └── _utils/                  # Helper, adapter, hook, dan type private
```

Folder yang diawali underscore adalah private folder untuk grouping kode dan tidak menjadi segment route baru.

Contoh dashboard pelatih:

```text
app/pelatih/dashboard/
├── page.tsx
├── _components/
│   ├── announcement-preview.tsx
│   ├── daily-summary.tsx
│   ├── dashboard-header.tsx
│   ├── leave-preview.tsx
│   ├── material-session-detail.tsx
│   ├── quick-actions.tsx
│   └── schedule-preview.tsx
└── _utils/
    ├── dashboard-helpers.ts
    └── types.ts
```

## Aturan penempatan file

### Masuk ke `_components/`

Tempatkan komponen di sini apabila komponen tersebut:

- hanya dipakai oleh route/feature yang sedang dikerjakan;
- memiliki markup, state, atau behavior yang spesifik terhadap feature;
- tidak memiliki alasan untuk dipakai lintas actor atau lintas halaman.

### Masuk ke `_utils/`

Tempatkan helper, adapter, hook, constant, dan type di sini apabila hanya dipakai oleh feature tersebut. Contohnya formatter view, resolver data API, `useCountUp`, dan type dashboard.

### Tetap di `components/`

Gunakan `components/` untuk komponen yang benar-benar reusable lintas route atau actor. Contohnya:

- `MobileDock`;
- `HomeBannerCarousel` yang dipakai dashboard siswa dan pelatih;
- `MateriDetailView` yang dipakai lebih dari satu flow.

### Tetap di `lib/`

Data access tidak dipindah ke folder route. Service API, schema, query hook yang dipakai lintas halaman, dan cache key tetap berada di `lib/api/`.

## Batas dependency

```text
page.tsx
├── _components/     # boleh dipakai page dan sesama component feature
├── _utils/          # boleh dipakai page dan component feature
├── components/      # shared UI
├── lib/api/         # data access
└── store/           # global state
```

Aturan praktis:

- `page.tsx` boleh mengimpor `_components` dan `_utils` secara relatif.
- `_components` boleh mengimpor `_utils` secara relatif.
- `_utils` tidak boleh mengimpor component UI.
- Feature route tidak boleh mengimpor file dari route lain hanya untuk memakai helper kecil; pindahkan helper yang memang shared ke `lib/` atau `components/`.
- Hindari import dari `page.tsx` route lain. Ini berisiko membuat coupling dan circular dependency.
- Gunakan alias `@/` untuk module global, dan import relatif `./_components` / `../_utils` untuk module private feature.

## Kenapa colocated structure

### Discoverability

Saat developer membuka route, semua bagian khusus route bisa ditemukan dari folder yang sama. Tidak perlu menebak-nebak apakah component berada di `components/features`, folder actor, atau folder lain.

### Ownership lebih jelas

File yang berada di dalam route menunjukkan bahwa file tersebut dimiliki oleh route itu. Perubahan dashboard pelatih tidak langsung terlihat sebagai perubahan pada shared component.

### Perubahan lebih aman

Dependency feature menjadi lebih lokal. Risiko mengubah halaman lain karena tanpa sengaja mengubah komponen yang dianggap shared menjadi lebih kecil.

### Page lebih mudah dibaca

`page.tsx` fokus pada query, state orchestration, transformasi data, dan susunan section. Markup section yang panjang dipisah ke component private.

### Refactor dan handoff lebih mudah

Developer berikutnya dapat memahami satu feature tanpa membaca seluruh repository. Handoff juga bisa menunjuk ke satu folder sebagai unit kerja yang lengkap.

### Skalabilitas repository

Ketika jumlah actor dan feature bertambah, struktur tetap mengikuti domain aplikasi, bukan satu folder global yang semakin besar dan sulit dinavigasi.

## Checklist saat membuat feature baru

- [ ] Buat route di `app/[actor]/[feature]/`.
- [ ] Jadikan `page.tsx` sebagai orchestrator.
- [ ] Buat `_components/` untuk UI yang private.
- [ ] Buat `_utils/` untuk helper, adapter, hook, dan type yang private.
- [ ] Pastikan komponen shared tetap berada di `components/`.
- [ ] Pastikan service/query tetap berada di `lib/api/`.
- [ ] Gunakan import relatif untuk kode private feature.
- [ ] Cari reference lama dengan `rg` setelah pemindahan.
- [ ] Jalankan lint, TypeScript, build, dan `git diff --check`.
- [ ] Tambahkan atau perbarui handoff feature terkait.

## Checklist saat memindahkan feature lama

1. Cari semua pemakai file dengan `rg`.
2. Pastikan file hanya dipakai feature yang akan dipindahkan.
3. Pindahkan UI ke `_components/` dan helper/type ke `_utils/`.
4. Ubah import menjadi relative import private.
5. Cari ulang reference ke path lama.
6. Jangan mengubah markup, className, query, atau behavior jika scope hanya refactor struktur.
7. Jalankan validasi sebelum handoff.

## Scope yang tidak termasuk

Colocated structure bukan alasan untuk:

- memecah semua komponen menjadi file kecil tanpa kebutuhan;
- menduplikasi komponen shared yang sudah stabil;
- memindahkan API service ke folder route;
- mengubah design, spacing, typography, atau behavior tanpa requirement terpisah;
- menghapus type safety hanya agar pemindahan lebih cepat.
