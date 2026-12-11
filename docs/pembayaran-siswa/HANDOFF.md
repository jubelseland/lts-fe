# Pembayaran Siswa — Handoff terakhir

**Terakhir diperbarui:** 1 Desember 2026

**Route:** `/siswa/pembayaran`  
**Status:** Live API. BTN VA dan pembayaran manual QRIS memakai API BE. Flow sampai halaman sukses + unduh kwitansi PDF.

> **Update QRIS 1 Desember 2026:** baca [HANDOFF-2026-12-01.md](HANDOFF-2026-12-01.md) untuk kontrak QRIS, upload bukti wajib, retry setelah penolakan, dan kondisi UI terbaru.

Handoff mock lama ada di `docs/payment/pembayaran-handoff.md` (historis). Dokumen ini yang berlaku.

## Ringkasan

Satu route, empat view:

1. **List** — tab Tagihan + Riwayat
2. **Checkout** — pilih metode di wallet 3 lapis
3. **Instruksi** — nomor VA / QRIS / instruksi tunai untuk attempt lama, poll status 5 detik
4. **Sukses** — settled / lunas / paid, konfeti, tombol pulang ke beranda

List, checkout, instruksi, invoice, dan kwitansi tetap bahasa visual biru + kaca. **Halaman sukses sengaja putih** (bukan kartu biru), circle centang biru, konfeti di belakang layar.

Nama SSB di kartu kaca, invoice, dan kwitansi **bukan hardcode**. Pakai `useSsbProfile()` → `ssbProfile?.name?.trim() || "SSB Binna Banua"` (sama seperti dashboard). Siap multi-tenant.

## Alur

1. Dashboard → `/siswa/pembayaran`.
2. Tab **Tagihan**: summary total + daftar outstanding, sort jatuh tempo terdekat.
3. Tap baris. Kalau bill detail sudah punya attempt pending → **langsung instruksi** (skip checkout). Kalau tidak → wallet.
4. Metode tetap berasal dari `GET /payment-methods`. Pilihan Virtual Account memanggil `POST /bills/{billId}/payment` dengan `{ payment_method: "btn_va" }` dan header `Idempotency-Key`. Pembayaran manual QRIS memakai kontrak yang dijelaskan di [addendum 1 Desember 2026](HANDOFF-2026-12-01.md).
5. Saat Start VA berjalan, CTA checkout menampilkan spinner, pilihan metode terkunci, dan status proses bergaya biru-kaca. Instruksi VA memakai nomor dari `virtual_account.number` saja; jangan tampilkan `external_reference` sebagai kode VA. Saat BTN masih memproses, tampilkan status menunggu dan poll detail tagihan tiap 5 detik. Spinner **Cek status** hanya saat tap, bukan tiap poll.
6. Backend `payment_status: "paid"`, `status_code` `paid` / `lunas` / `settled` (atau `outstanding_amount = 0` + payment `settled_at`) → view **success**. Jangan toast lalu loncat riwayat.
7. Sukses: **Kembali ke Beranda** → dashboard. Back header → tab Riwayat.
8. Riwayat → sheet kwitansi. Unduh = JSON `GET /receipt` lalu PDF lewat proxy.

Kalau hanya 1 tagihan outstanding + attempt pending, buka `/siswa/pembayaran` langsung resume instruksi. Back dari situ (skip checkout) → dashboard.

## File

| Path | Peran |
|---|---|
| `app/siswa/pembayaran/page.tsx` | Shell: tab swipe, filter, checkout / instruksi / sukses. Dock disembunyikan di sukses |
| `app/siswa/pembayaran/_utils/use-student-payment-page.ts` | Query, start BTN VA, resume pending, `isFlowPaid` → `openSuccess` |
| `app/siswa/pembayaran/_utils/filter-payments.ts` | Filter list + sort due |
| `app/siswa/pembayaran/_utils/use-count-up.ts` | Nominal ~900ms, hormati reduced motion |
| `app/siswa/pembayaran/_components/payment-header.tsx` | Judul + 3 batang progress (checkout / instruksi / sukses) |
| `app/siswa/pembayaran/_components/bills-summary-card.tsx` | Hero biru + foil CC, tanda tangan tenant |
| `app/siswa/pembayaran/_components/instruction-view.tsx` | Panel biru + kartu kaca kode bayar |
| `app/siswa/pembayaran/_components/success-view.tsx` | Sukses putih, centang biru, konfeti |
| `app/siswa/pembayaran/_components/success-view.module.css` | Burst → jatuh pelan → fade |
| `app/siswa/pembayaran/_components/receipt-sheet.tsx` | Preview kwitansi + unduh PDF |
| `app/api/pwa-receipt/[billId]/route.ts` | Proxy server-side ke `.../receipt.pdf` |
| `lib/api/payments/payments.service.ts` | Payment methods, start BTN VA, `getReceipt`, `downloadReceipt` |
| `lib/api/payments/payments.catalog.ts` | `isFlowPaid`, VA code, `getReceiptDownloadUrl`, channel, format |
| `lib/api/payments/payments.schemas.ts` | Bill status, virtual account, receipt schemas |
| `lib/i18n/dictionaries/student/pembayaran.ts` | `student_spp_*` id/en |
| `store/payment-ui-store.ts` | `view`: `list` \| `checkout` \| `instruction` \| `success` |
| `next.config.ts` | Rewrite `/api/v1/:path*` di **`beforeFiles`** (supaya `.pdf` tidak 404 statis) |

Metode: `GET /pwa/student/payment-methods`. Pembayaran VA memakai endpoint start BTN; tidak membuat bill atau memakai endpoint `payment-attempts` dari flow checkout. QRIS memakai endpoint attempt manual sesuai [addendum](HANDOFF-2026-12-01.md).
`Idempotency-Key` dibuat otomatis. Gunakan key yang sama selama hasil operasi masih pending/unknown; key baru dipakai setelah backend meminta retry atau detail tagihan memastikan attempt gagal/rejected.

```
GET  /api/v1/pwa/student/payment-methods
POST /api/v1/pwa/student/bills/{billId}/payment
     Idempotency-Key: student-pay:<unique>
     { payment_method: "btn_va" }
GET  /api/v1/pwa/student/bills/{billId}                 # detail + payment_attempts + payment_status + virtual_account
GET  /api/v1/pwa/student/bills/{billId}/receipt         # JSON kwitansi
GET  /api/v1/pwa/student/bills/{billId}/receipt.pdf     # berkas PDF (lewat proxy)
```

Wallet stack **3 lapis** (`MAX_STACK_CARDS = 2` di belakang + 1 depan). Key metode = `paymentMethodId` (Kartu Kredit ≠ Transfer).

## Status lunas

`isFlowPaid(bill, attempt)` true jika salah satu:

- `attempt.status` / `status_code` ∈ `paid`, `lunas`, `settled`, `completed`, `success`
- bill `outstanding_amount === 0` dan status di set yang sama
- ada `payments[]` dengan `settled_at` / `paid_at` atau status paid

Trigger sukses:

- `payment_status === "paid"` dari status tagihan BTN
- Poll 5 detik di view instruksi
- Tap **Cek status**
- POST start BTN VA langsung mengembalikan `payment_status: "paid"`

Jangan `showHistory()` + toast sebagai ganti halaman sukses.

## Halaman sukses

- Latar **putih**. Bukan kartu gradient biru.
- Circle centang **`#2f5cd8`** + halo biru (bukan hijau).
- Konfeti full-screen di **belakang** konten: warna acak, burst dari centang, lalu **turun pelan dan fade**. Hormati `prefers-reduced-motion` (konfeti dimatikan).
- Kartu rincian putih: jenis, invoice, metode, tanggal, total, chip Lunas.
- Footer fixed, CTA `#0b1220` **Kembali ke Beranda** (sama dengan tombol checkout/instruksi).
- Dock mobile **tidak** tampil di view ini.

Keys i18n: `student_spp_title_success`, `student_spp_success_*`.

## Kwitansi / unduh PDF

`GET /receipt` mengembalikan JSON, bukan HTML:

```json
{
  "data": {
    "invoice_number": "INV-...",
    "receipt_number": "INV-...",
    "bill": { "...": "status Lunas, receipt_available, download_url" },
    "logo_url": "https://....r2.dev/...",
    "receipt_url": "https://.../bills/{id}/receipt.pdf",
    "download_url": "https://.../bills/{id}/receipt.pdf",
    "download_format": "pdf"
  }
}
```

Preview sheet memakai JSON ini (logo, invoice, status, nominal). Field kosong (`student`, `bill_type`) diisi dari detail bill.

**Jangan** fetch `localhost:.../receipt.pdf` langsung. Next menganggap `.pdf` file statis → 404. **Jangan** unduh HTML.

Alur unduh:

1. `GET /receipt` (JSON)
2. `bill.id` yang valid (bukan `undefined`, bukan `payment.id`)
3. Browser `GET /api/pwa-receipt/{billId}` + Bearer + `X-Active-Actor`
4. Route handler fetch `{API}/api/v1/pwa/student/bills/{billId}/receipt.pdf`
5. Nama file `kwitansi-{invoice_number}.pdf`

`getPaymentBillId` hanya `finance_bill_id` atau `bill.id`.

## UI yang harus dipertahankan

### Summary + instruksi (biru kaca)

- Gradien biru senada wallet, tepi pekat.
- Foil kaca: belakang stripe; depan chip, NFC, PAN, valid thru, pita tanda tangan **nama tenant**.
- Kartu belakang tidak tembus ke depan. Vignette tepi.
- Nama panjang di signature: ellipsis.

### List

- Kontainer putih rounded, **tanpa** halo `border-slate-100`.
- Baris ramping. Tagihan: `Jatuh Tempo 30 Sep · 13 hari lagi`. Riwayat: tanggal · metode · Lunas.

### Checkout

- Pocket 3D, jahitan atas & bawah saja.
- Stack 3 lapis. Ganti metode: kartu lama turun, baru naik.
- Label **Jatuh Tempo** + ikon kalender.
- CTA navy `#0b1220` rounded-full.

### Invoice

- BottomSheet unpaid, stempel belum dibayar, satu tombol cetak.

### Kwitansi

- Header biru + logo tenant/`logo_url` + chip Lunas. Count-up tiap buka sheet.

## Filter

Tombol `SlidersHorizontal` kanan tab. Aktif → gelap + titik.

| Kontrol | Tagihan | Riwayat |
|---|---|---|
| Chip jatuh tempo | Semua / **H-7** / Lewat tempo | disembunyikan |
| Jenis | chip `bill_type` | sama |
| Rentang | `due_date` | `paid_at` |

- **H-7** / **D-7**: `0 <= daysLeft <= 7`.
- `DateRangePicker` jangan auto-close setelah tanggal kedua.
- Summary total dan tab count **tidak** ter-filter.
- State filter di `page.tsx`, bukan Zustand.

## Count-up (~900ms)

| Tempat | Count-up |
|---|---|
| Summary tagihan | ya, replay balik ke tab Tagihan |
| Baris list | tidak |
| Wallet checkout | ya |
| Instruksi | ya |
| Kwitansi | ya, replay tiap buka |
| Sukses (nominal di subtitle + total) | ya |

## Poll instruksi

- `refetchInterval: 5_000` hanya saat `view === "instruction"`.
- Spinner tombol = `isManualChecking`, bukan `isFetching`.
- Tidak ada timeout poll. Berhenti saat pindah view (sukses / back).

## QA cepat

1. Login siswa → `/siswa/pembayaran`. Summary biru, tanda tangan = nama SSB profil, bukan “Bina Mulia”.
2. List ramping, tanpa halo abu.
3. Checkout: metode dari API, stack 3, Transfer ≠ Kartu Kredit. VA memanggil `POST /payment`; uji QRIS manual dan upload bukti sesuai [addendum](HANDOFF-2026-12-01.md).
4. Invoice unpaid → cetak.
5. Instruksi biru + kode kaca. Poll 5s. Tap cek status: spinner hanya saat tap.
6. Admin set lunas / settled → halaman sukses putih, centang biru, konfeti burst lalu jatuh dan hilang.
7. Sukses: Beranda → dashboard. Back → Riwayat.
8. Riwayat → kwitansi. Unduh PDF (bukan HTML). Network: `/receipt` JSON + `/api/pwa-receipt/{uuid}`. Tidak ada `/bills/undefined/receipt`.
9. Filter H-7 / D-7. Reduced motion: konfeti mati, count-up langsung ke angka.
10. Setelah ubah `next.config.ts`, restart `bun dev`.

## Yang tidak diubah

- Dashboard / dock / PWA shell (kecuali dock disembunyikan di sukses).
- Handoff mock `docs/payment/pembayaran-handoff.md`.

```bash
bun dev --port=3001
```
