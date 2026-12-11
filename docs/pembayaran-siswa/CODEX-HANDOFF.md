# Codex prompt — lanjutkan Pembayaran Siswa

Salin **seluruh isi file ini** ke Codex. Jangan mulai coding sebelum baca `docs/pembayaran-siswa/HANDOFF.md` di repo ini. File itu sumber kebenaran UI/API pembayaran.

---

Kamu lanjutkan PWA siswa SSB Binna Banua (`ssb-binna-banua-pwa`), Next.js 16, route `/siswa/pembayaran`.

Baca dulu, urutan ini:

1. `docs/pembayaran-siswa/HANDOFF.md` — sumber kebenaran pembayaran (wajib)
2. Addendum terbaru, saat ini `docs/pembayaran-siswa/HANDOFF-2026-12-01.md` — detail implementasi QRIS hari ini
3. `app/siswa/pembayaran/page.tsx`
4. `app/siswa/pembayaran/_utils/use-student-payment-page.ts`
5. `store/payment-ui-store.ts`
6. `lib/api/payments/*`

Handoff mock lama `docs/payment/pembayaran-handoff.md` **jangan** dipakai.

## Tugasmu

Lanjutkan fitur pembayaran siswa **dari state handoff itu**, jangan rewrite flow. Kalau user belum kasih task spesifik: tanya dulu, atau perbaiki regression yang jelas. Jangan commit kecuali diminta.

## Yang sudah selesai — jangan dirombak tanpa alasan

- Empat view satu route: `list` → `checkout` → `instruction` → `success`
- Metode dari `GET /api/v1/pwa/student/payment-methods`; POST attempt `{ amount, payment_method_id }` (UUID), bukan `channel`
- Wallet stack 3 lapis; key React = `paymentMethodId` (Transfer ≠ Kartu Kredit)
- Resume attempt pending dari bill **detail** (`payment_attempts`), skip checkout
- Poll instruksi 5 detik; spinner Cek status hanya `isManualChecking`
- Lunas (`paid` / `lunas` / `settled`) → halaman **success**, bukan toast + tab Riwayat
- Sukses: latar putih, centang `#2f5cd8`, konfeti belakang layar burst lalu jatuh fade, CTA `#0b1220` Kembali ke Beranda, dock disembunyikan
- Nama SSB: `useSsbProfile()` → `ssbProfile?.name?.trim() || "SSB Binna Banua"` — jangan hardcode Bina Mulia
- Kwitansi: `GET /receipt` JSON, unduh PDF lewat `GET /api/pwa-receipt/{billId}` (proxy ke `.../receipt.pdf`). Jangan HTML. Jangan fetch `.pdf` langsung di localhost
- `getPaymentBillId` hanya `finance_bill_id` atau `bill.id`

## Aturan UI

List / checkout / instruksi / invoice / kwitansi = biru + kaca. Sukses = putih. CTA navy `#0b1220` rounded-full. Filter H-7/D-7, state di `page.tsx`. Count-up ~900ms, hormati `prefers-reduced-motion`. Copy i18n `student_spp_*` id+en.

Next.js 16: cek `node_modules/next/dist/docs/` sebelum API baru. Colocation `_components` / `_utils`. `next.config.ts` rewrite `/api/v1/:path*` di **beforeFiles**.

Dev: `bun dev --port=3001`

## Isi handoff (salinan)

### Ringkasan

Satu route, empat view:

1. **List** — tab Tagihan + Riwayat
2. **Checkout** — pilih metode di wallet 3 lapis
3. **Instruksi** — kode bayar / QRIS / tunai, poll status 5 detik
4. **Sukses** — settled / lunas / paid, konfeti, tombol pulang ke beranda

### Alur

1. Dashboard → `/siswa/pembayaran`
2. Tab Tagihan: summary + outstanding, sort due terdekat
3. Tap baris. Attempt pending di detail → langsung instruksi. Kalau tidak → wallet
4. POST `{ amount, payment_method_id }`
5. Instruksi + poll 5s
6. `isFlowPaid` → view success
7. Sukses: Beranda → dashboard. Back header → Riwayat
8. Riwayat → sheet kwitansi. Unduh PDF via proxy

Satu tagihan outstanding + pending: buka halaman langsung resume instruksi. Back skip-checkout → dashboard.

### API

```
GET  /api/v1/pwa/student/payment-methods
POST /api/v1/pwa/student/bills/{billId}/payment-attempts
     { amount, payment_method_id }
GET  /api/v1/pwa/student/bills/{billId}
GET  /api/v1/pwa/student/bills/{billId}/receipt
GET  /api/v1/pwa/student/bills/{billId}/receipt.pdf   # hanya lewat proxy
```

Unduh: JSON `/receipt` → `GET /api/pwa-receipt/{billId}` + Bearer + `X-Active-Actor` → file `kwitansi-{invoice}.pdf`. Jangan `/bills/undefined/receipt`.

### File kunci

- `app/siswa/pembayaran/page.tsx`
- `app/siswa/pembayaran/_utils/use-student-payment-page.ts`
- `app/siswa/pembayaran/_components/success-view.tsx`
- `app/siswa/pembayaran/_components/receipt-sheet.tsx`
- `app/api/pwa-receipt/[billId]/route.ts`
- `lib/api/payments/payments.service.ts`
- `lib/api/payments/payments.catalog.ts` (`isFlowPaid`, `getReceiptDownloadUrl`)
- `store/payment-ui-store.ts`
- `lib/i18n/dictionaries/student/pembayaran.ts`

Kalau ada yang bentrok dengan `docs/pembayaran-siswa/HANDOFF.md` di disk, **ikuti file di disk**.
