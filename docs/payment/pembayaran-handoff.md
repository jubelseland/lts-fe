# Pembayaran SPP Siswa — Handoff

**Tanggal:** 2026-09-09  
**Status:** UI + domain layer done (mock in-memory). Siap flip ke API Laravel.  
**Scope:** PWA Siswa — daftar tagihan, checkout metode, instruksi bayar. Emoji kartu diganti Lucide.

---

## 1) Ringkas

Modul **Pembayaran SPP** (`/siswa/pembayaran`) tidak lagi pakai emoji di kartu tagihan.

Icon kartu:

- Tagihan urgent → `AlertTriangle` (rose)
- Event → `Trophy` (sky)
- SPP biasa → `Wallet` (sky)
- Riwayat lunas → `CheckCircle2` (emerald, sudah ada)

Data dummy pindah ke domain layer. Flag `PAYMENT_API_ENABLED = false` di service — flip ke `true` saat endpoint live. Mock in-memory (bukan localStorage); refresh mengembalikan 2 tagihan + 3 riwayat.

---

## 2) Route & File

| Route | File | Deskripsi |
|---|---|---|
| `/siswa/pembayaran` | `app/siswa/pembayaran/page.tsx` | List tagihan/riwayat, checkout, instruksi |
| Kartu | `components/cards/SppCard.tsx` | Pending + history; icon Lucide |

### Domain layer

| File | Peran |
|---|---|
| `lib/api/payments/payments.schemas.ts` | Zod: bill, history, method, response |
| `lib/api/payments/payments.catalog.ts` | `formatIdr`, tanggal, VA, icon kind/tone |
| `lib/api/payments/payments.mock.ts` | 2 pending + 3 history + metode QRIS/VA |
| `lib/api/payments/payments.service.ts` | Mock ↔ API (`PAYMENT_API_ENABLED`) |
| `lib/api/payments/use-payments.ts` | `useStudentPayments`, `useConfirmPayment` |

### i18n

`lib/i18n/dictionaries/student/pembayaran.ts` — keys `student_spp_*` (id/en). Wiring di `dictionaries.ts` sudah ada. Emoji di copy (toast/empty/notice) dihapus; notice pakai icon `Zap`.

---

## 3) Alur Siswa

1. Dashboard / Notif → `/siswa/pembayaran`.
2. Tab Tagihan: hero total + kartu pending. Tab Riwayat: transaksi lunas.
3. Bayar → pilih metode → instruksi QRIS / VA → **Saya Sudah Bayar** (mock confirm).
4. Tagihan pindah ke riwayat. Back di checkout/instruksi mundur view; di list ke dashboard.

Loading: skeleton hero + 2 kartu.

---

## 4) Model Data

```ts
PaymentBill { id, title, due_date, amount, kind: "spp"|"event"|"other", is_urgent }
PaymentHistoryItem { id, title, paid_at, amount, method }
PaymentMethod { id, name, type: "bank"|"qris", logo, va_number? }
StudentPayments { pending[], history[], methods[] }
```

Mock default: SPP Agustus 200rb (urgent) + Piala Gubernur 150rb (event). Metode: QRIS, BCA/BNI/BRI/BTN VA.

---

## 5) Kontrak API (target)

Flag: `lib/api/payments/payments.service.ts` → `PAYMENT_API_ENABLED`.

```
GET  /api/v1/pwa/student/payments
POST /api/v1/pwa/student/payments/:id/confirm   body: { method_id }
Auth: Bearer JWT (bb.access_token) via fetchApi requireAuth
```

Schemas `.passthrough()` — field extra Laravel aman.

---

## 6) React Query

```ts
paymentQueryKeys = { all: ["payments"], mine: ["payments", "mine"] }
useStudentPayments()
useConfirmPayment() // invalidate ["payments"]
```

Mock delay 160ms.

---

## 7) Yang Belum / TODO

- Backend live; set `PAYMENT_API_ENABLED = true`.
- Gateway nyata (QRIS/VA dari midtrans/xendit), bukan tombol konfirmasi dummy.
- Judul tagihan masih string mock ID; BE kirim title siap tampil.
- Foto/logo bank: mock pakai `/bca.png` dst di `public/`.

---

## 8) Cara Lanjut

```bash
bun dev --port=3001
# Flip: payments.service.ts → PAYMENT_API_ENABLED = true
```

QA cepat (mock):

1. Login siswa → Pembayaran SPP.
2. Kartu pertama icon segitiga (bukan ⚠️), kedua piala (bukan ⚽).
3. Bayar → QRIS/VA → Saya Sudah Bayar → pindah ke Riwayat.

Handoff lain: `docs/team-tim-handoff.md`, `docs/materi-jadwal-handoff.md`.
