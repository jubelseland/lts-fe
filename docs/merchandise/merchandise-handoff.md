# Marketplace / Store Siswa — Handoff

**Tanggal:** 2026-09-23  
**Status:** Live API (catalog, cart, favorites, orders). QRIS **statis**.  
**Scope:** PWA Siswa — SSB Store (`/siswa/merchandise` + keranjang + pembayaran).  
**Kontrak:** Bruno **SIMS SSB API → 90 Shared PWA → 03 Marketplace**.

Chat berikutnya: attach **`docs/merchandise/merchandise-handoff.md`**.

---

## 0) Wajib baca (23 Sep)

Produk sekarang punya **`sizes` di level produk** (bukan cuma di variant). Jangan campur dengan `variants[].sizes`.

| Tempat | Artinya |
|---|---|
| `product.sizes[]` | SKU **produk utama**. Field `marketplace_product_id`. Bisa `ALL_SIZE` atau XS–XXL. |
| `variants[].sizes[]` | SKU **variant**. Field `marketplace_product_variant_id`. |

Opsi di sheet/detail:

- Ada variant aktif → `[produk utama, ...variants]`. Produk utama **bukan** variant palsu dari BE.
- Tidak ada variant → `[produk utama]` saja, picker variant disembunyikan (`options.length === 1`).

Payload keranjang / checkout:

```ts
// produk utama (kind: "default") — JANGAN kirim variant_id / variant_size_id
{ product_id, quantity, size_id, product_size_id, marketplace_product_size_id, size }

// variant
{ product_id, quantity, variant_id, variant_size_id }
```

BE 422 `"Ukuran produk wajib dipilih"` = field ukuran **produk** kosong. Bukan karena chip UI belum dipilih.

Checkout map dari cart: `toCartCheckoutItem`. Item tanpa variant kirim `size_id` dari `marketplace_product_size_id` / `product_size` / `product.sizes`. Kalau cart lama tidak nyimpen id, `createOrder` GET product lalu ambil `ALL_SIZE` / size tunggal.

---

## 1) Ringkas

Store siswa live ke Laravel. Listing, detail, favorit, keranjang, checkout, riwayat, halaman QRIS.

Pembayaran **bukan** gateway:

1. Checkout → `POST /orders`.
2. QRIS merchant **statis** (tidak bawa nominal).
3. Siswa scan, ketik nominal persis, tunggu admin.
4. `completed` → lunas. `cancelled` → batal. Sisanya → menunggu. Poll 8 detik.

Auth: `Authorization: Bearer` JWT via `fetchApi`. Bukan NextAuth.

---

## 2) Route & file

| Route | File | Back ke |
|---|---|---|
| `/siswa/merchandise` | `app/siswa/merchandise/page.tsx` | `/siswa/dashboard` |
| `/siswa/merchandise/:id` | `app/siswa/merchandise/[id]/page.tsx` | Store |
| `/siswa/merchandise/favorit` | `app/siswa/merchandise/favorit/page.tsx` | Store |
| `/siswa/merchandise/pesanan` | `app/siswa/merchandise/pesanan/page.tsx` | Store |
| `/siswa/merchandise/pembayaran/:orderId` | `app/siswa/merchandise/pembayaran/[orderId]/page.tsx` | Store |
| `/siswa/keranjang` | `app/siswa/keranjang/page.tsx` | Store |

| File | Peran |
|---|---|
| `app/siswa/merchandise/_components/add-to-cart-sheet.tsx` | Sheet listing/favorit. ≥2 opsi tetap buka setelah add |
| `app/siswa/merchandise/_components/payment-success-mark.tsx` | Orbit + centang halaman lunas |
| `app/siswa/merchandise/_utils/product-view.ts` | Map API → view, opsi utama/variant, `buildAddCartPayload` |
| `app/siswa/merchandise/_utils/product-view.ts` → `KIT_SIZES` | ALL_SIZE di UI = XS–XXL |
| `components/features/merchandise/category-pills.tsx` | FA webfont + lucide-animated saat aktif |
| `components/features/merchandise/product-image.tsx` | Foto + skeleton; URL publik langsung |
| `lib/nav/section-back.ts` | Hierarki back. Jangan `router.back()` |
| `lib/hooks/use-swipe-tabs.ts` | Pointer capture ditunda sampai swipe horizontal (~8px). Desktop click kartu tetap hidup |

Domain:

| File | Peran |
|---|---|
| `lib/api/marketplace/marketplace.schemas.ts` | Zod `.passthrough()` + `.nullish()`. Product `sizes` default `[]` |
| `lib/api/marketplace/marketplace.catalog.ts` | Media, stok **total**, cart/order helpers |
| `lib/api/marketplace/marketplace.service.ts` | Live fetch. POST 2xx **jangan** di-retry path kedua |
| `lib/api/marketplace/use-marketplace.ts` | React Query. Cart/order invalidate catalog stok |
| `lib/i18n/dictionaries/student/merchandise.ts` | `student_merch_*` (ID + EN) |

```ts
MARKETPLACE_CATALOG_API_ENABLED = true
MARKETPLACE_ORDER_API_ENABLED = true
```

---

## 3) Kontrak API

Base: `NEXT_PUBLIC_API_BASE_URL` (staging `https://staging-ssb.jubelse.com`).  
GET: `/api/v1/pwa/marketplace/...` lalu `/pwa/marketplace/...`.  
POST/PATCH/DELETE: HTTP **2xx tidak diulang** ke path cadangan.

```
GET    /pwa/marketplace/categories          # icon: "fa-solid fa-shirt"
GET    /pwa/marketplace/products?q=&category_id=
GET    /pwa/marketplace/products/:id

GET    /pwa/marketplace/favorites
POST   /pwa/marketplace/products/:id/favorite
DELETE /pwa/marketplace/products/:id/favorite

GET    /pwa/marketplace/cart
POST   /pwa/marketplace/cart/items
PATCH  /pwa/marketplace/cart/items/:id
DELETE /pwa/marketplace/cart/items/:id
DELETE /pwa/marketplace/cart

POST   /pwa/marketplace/orders
GET    /pwa/marketplace/orders              # list-own. Jangan filter buyer_user_id
GET    /pwa/marketplace/orders/:id
POST   /pwa/marketplace/orders/:id/cancel

GET    /pwa/marketplace/qris
```

Checkout: `items.map(toCartCheckoutItem)` → `POST /orders` → coba `DELETE /cart` → **selalu** `push /siswa/merchandise/pembayaran/:orderId` kalau `data.id` ada.

Favorit: `useToggleMarketplaceFavorite({ productId, favorite })`. `favorite: true` → DELETE.

---

## 4) Produk, ukuran, payload

### Shape catalog (ringkas)

```json
{
  "id": "…",
  "price": "250000.00",
  "stock_quantity": 3,
  "total_stock_quantity": 8,
  "sizes": [
    {
      "id": "a2340ee9-…",
      "marketplace_product_id": "…",
      "size": "ALL_SIZE",
      "price": "250000.00",
      "stock_quantity": 4,
      "is_active": true
    }
  ],
  "variants": [
    {
      "id": "…",
      "name": "Jersey Merah",
      "sizes": [
        { "id": "…", "marketplace_product_variant_id": "…", "size": "L", "stock_quantity": 4 }
      ]
    }
  ]
}
```

`sizes: []` = tidak ada picker ukuran di opsi utama. Jangan isi palsu di FE.

### ALL_SIZE

- Token: `ALL_SIZE` / `ALLSIZE` / `FREE_SIZE` / `ONE_SIZE`.
- UI: pill kit `XS S M L XL XXL`.
- Payload: **id record ALL_SIZE**, bukan id XS palsu. Field `size` kirim `"ALL_SIZE"`.
- Label tampilan: **All Size** (`formatSizeLabel` / `getOrderItemSizeLabel`). Jangan tampilkan `ALL_SIZE` mentah di ringkasan.

### Stok (efektif BE)

BE kirim dua angka. Jangan jumlahkan `sizes[]` / `variants[].sizes[]` di FE.

| Field | Arti |
|---|---|
| `stock_quantity` | Stok efektif untuk checkout |
| `total_stock_quantity` | Stok produk utama + seluruh stok varian aktif |

| Permukaan | Sumber |
|---|---|
| **Kartu list / favorit** | `total_stock_quantity` via `getProductTotalStock()` |
| **Sheet + detail + tombol checkout** | Stok opsi/ukuran yang dipilih: `sizes[].stock_quantity` atau `variants[].sizes[].stock_quantity` via `selectedOptionStock()` |

Kalau `total_stock_quantity` belum ada, kartu fallback ke `stock_quantity`.

Setelah add/update/hapus cart, checkout (sukses/gagal), atau batal order → invalidate catalog + favorites. Sheet yang terbuka refetch detail produk. Jangan andalkan stok cache lokal.

Error checkout/add: `ORDER_OUT_OF_STOCK`, `PRODUCT_SIZE_REQUIRED`, `VARIANT_SIZE_REQUIRED` → `marketplaceErrorMessage()`.

`inStock` kartu = `total_stock_quantity > 0`.

---

## 5) Order item (list + detail)

BE kirim `order_items` (bukan selalu `items`). Helper `getOrderItems()`.

Produk utama:

```json
{
  "marketplace_product_variant_id": null,
  "marketplace_product_variant_size_id": null,
  "variant": null,
  "variant_size": null,
  "variant_name_snapshot": null,
  "size_snapshot": "ALL_SIZE",
  "marketplace_product_size_id": "93240bf1-…",
  "product_size": { "id": "93240bf1-…", "size": "ALL_SIZE", "price": "50000.00" }
}
```

Variant: `variant` + `variant_size` terisi, `product_size` / `marketplace_product_size_id` = null.

Uang: string `"50000.00"` → `moneySchema`. Nested object bisa `null`. Schema `.nullish()` + salvage parse.

Status FE (`normalizeOrderStatus`):

| Phase | BE | UI |
|---|---|---|
| `paid` | `completed`, `paid`, `success`, `confirm`, `settled` | Selesai |
| `cancelled` | `cancelled`, `void`, `reject`, `expired` | Batal |
| `waiting` | `pending`, `checkout`, lainnya | Menunggu |

---

## 6) UI yang sudah disepakati

**Jangan redesign** kecuali diminta. Token: `bg-[#f8f7ff]`, aksen `#4f46e5`, kartu `rounded-[22-28px]`, `max-w-lg`.

- Kategori: `icon` Font Awesome dari API (`fa-solid fa-shirt`). CSS FA di `app/layout.tsx`. Pill aktif: lucide-animated. Aksen: All = `id === "all"` saja (jangan `.includes("all")` — nabrak `football`). Shorts/celana oranye, sepatu biru, aksesoris emerald, jersey orange-500.
- Desktop: klik kartu harus buka detail. `useSwipeTabs` jangan `setPointerCapture` di pointerdown.
- i18n store/detail/sheet/bayar: `t("student_merch_*")`.
- Riwayat: label **No. pesanan** di atas `order_number`.
- Halaman bayar **waiting**: QRIS + nomor order + ikon scan.
- Halaman bayar **paid**: sembunyikan ikon barcode. Orbit ungu + centang animasi (`PaymentSuccessMark`). Nomor order + ringkasan produk. Footer i18n `student_merch_pay_back_home` (ID: Kembali ke Store, EN: Back to Home) → `/siswa/merchandise`. Warna success = **ungu brand**, bukan hijau. Hijau hanya badge Selesai di list.
- Back: `useSectionBack()`. Store → dashboard. Nested merch → Store.

---

## 7) Foto

URL R2 penuh sering muncul:

`https://pub-d8ff5d84e47e43f3b6e2f21d4a6ea747.r2.dev/marketplace-products/….webp`

Publik `http(s)` → `img src` langsung. **Jangan** `next/image`. **Jangan** fetch blob + Bearer ke R2.

QRIS: `GET /qris` → `data.photo_qris` (signed ~600s). Gagal → `/images/merchandise/qris-static.svg`.

---

## 8) React Query

```ts
marketplaceQueryKeys = {
  categories, products(q, categoryId), product(id), image(path),
  orders, order(id), favorites, cart, qris
}
```

- `useMarketplaceOrder`: poll 8s selama `waiting`.
- Add/update/remove/clear cart, create/cancel order → invalidate products + favorites (stok kartu).
- `isError` keranjang/pesanan → tombol Coba lagi, bukan skeleton abadi.

---

## 9) Alur bisnis

1. Login JWT → Store.
2. Search/kategori API; filter harga client-side.
3. Kartu → detail. Ikon cart → sheet.
4. Heart → API favorite.
5. Add → `POST /cart/items` (payload beda utama vs variant).
6. Keranjang → PATCH/DELETE → checkout `POST /orders` (ukuran produk ikut).
7. Bayar QR statis, salin nominal, admin `completed`.
8. Header: riwayat (badge waiting), Heart, Cart.

---

## 10) Residual (bukan blocker)

- Zustand `store/cart-store.ts` + `wishlist-store.ts` tidak dipakai UI.
- `lib/data/merchandise.ts` hanya type `MerchProduct` + dummy lama.
- Catalog belum pagination.
- Satu `image_path` per product/varian (bukan carousel).
- QR dinamis / gateway / webhook auto-paid **bukan** scope.
- CORS localhost → staging: origin FE harus di-allow.

---

## 11) Cara lanjut

```bash
bun dev
NEXT_PUBLIC_API_MODE=staging
NEXT_PUBLIC_API_BASE_URL=https://staging-ssb.jubelse.com
```

QA:

1. Produk dengan variant: sheet punya opsi utama + variant. Add utama kirim `size_id` / `marketplace_product_size_id`, bukan `variant_size_id`.
2. Produk tanpa variant + `sizes: [{ ALL_SIZE }]`: picker XS–XXL, payload id ALL_SIZE. Checkout tidak 422.
3. Kartu stok = total (utama + semua variant). Sheet stok = per opsi.
4. Add/checkout → angka stok kartu berubah setelah refetch.
5. ALL_SIZE di ringkasan order tampil **All Size**.
6. Riwayat: label No. pesanan. Tap completed → halaman success ungu, tanpa ikon barcode, tombol footer.
7. Desktop: klik kartu buka detail.
8. Store back → dashboard. Cart/favorit/riwayat back → Store.
9. Checkout 1x → 1 order. Lanjut QR meski clear cart gagal.
10. Admin complete → UI Selesai (≤8s).

---

## 12) File sentuh gelombang 20–23 Sep

```
app/siswa/merchandise/_utils/product-view.ts
app/siswa/merchandise/_components/add-to-cart-sheet.tsx
app/siswa/merchandise/_components/payment-success-mark.tsx
app/siswa/merchandise/[id]/page.tsx
app/siswa/merchandise/pesanan/page.tsx
app/siswa/merchandise/pembayaran/[orderId]/page.tsx
app/siswa/keranjang/page.tsx
components/features/merchandise/category-pills.tsx
lib/api/marketplace/marketplace.schemas.ts
lib/api/marketplace/marketplace.catalog.ts
lib/api/marketplace/marketplace.service.ts
lib/api/marketplace/use-marketplace.ts
lib/api/marketplace/marketplace.mock.ts
lib/i18n/dictionaries/student/merchandise.ts
lib/hooks/use-swipe-tabs.ts
docs/merchandise/merchandise-handoff.md
```

Tidak menyentuh SPP (`/siswa/pembayaran`), cidera, jadwal.

---

> Prompt lanjut: Store siswa live. Product.sizes = SKU utama, variants[].sizes = SKU variant. Cart/order produk utama pakai size_id + marketplace_product_size_id. Kartu stok total, sheet stok per opsi. QRIS tetap statis. Success lunas ungu + orbit, nomor order di list. Baca `docs/merchandise/merchandise-handoff.md`.
