# QRIS Manual Payment Implementation Plan

> **For agentic workers:** Execute this plan natively in the current session. The user explicitly requested implementation and asked to preserve the existing design.

**Goal:** Implement the backend QRIS bill-payment contract in the existing student payment flow without redesigning its screens.

**Architecture:** Extend the payment schema/service/query layer for the tenant QR image and multipart payment-attempt submission. Route QRIS checkout into the existing instruction view, collect amount and optional proof there, then refresh bill detail so the existing pending-verification state is shown. Keep the current VA payment flow intact.

**Tech Stack:** Next.js 16 App Router, React, TanStack Query, Zod, existing `fetchApi` and student payment UI.

**Spec:** User-provided QRIS bill-payment API contract attachment.

## Global Constraints

- Authenticated student endpoints use `/api/v1/pwa/student` and derive tenant/student identity from the token.
- QRIS image is static per tenant and may be `null`; do not use the marketplace QRIS fallback.
- Create attempts with `POST /bills/{bill}/payment-attempts` as multipart fields `amount`, `payment_method_id`, and optional `proof_image`.
- `proof_image` accepts JPG/JPEG/PNG/WEBP up to 5 MB; amount must be positive and no greater than the outstanding amount.
- Manual QRIS attempt status `pending` means waiting for admin verification; VA fields do not determine QRIS approval.
- Preserve existing payment screen design and existing VA behavior.

## Review Focus

- Missing tenant QR image: explain that QRIS is unavailable and prevent a payment request.
- Existing pending attempt: resume it and prevent duplicate submission.
- API duplicate/already-paid/not-payable errors: surface backend messages and refresh bill detail.
- Oversized or unsupported proof file and amount above outstanding: block submission client-side.
- Keep the user's pre-existing `bun.lock` edit untouched.

---

### Task 1: QRIS API contract

**Files:**
- Modify: `lib/api/payments/payments.schemas.ts`
- Modify: `lib/api/payments/payments.service.ts`

Add response schemas for the QR image and manual payment-attempt response. Add authenticated `getQris()` and multipart `submitPaymentAttempt(billId, formData)` methods using the exact contract paths and no JSON content-type override.

### Task 2: Query and mutation hooks

**Files:**
- Modify: `lib/api/payments/use-payments.ts`

Add a refreshable QR-image query and a payment-attempt mutation that invalidates the selected bill and bill-list queries after success.

### Task 3: Existing QRIS payment flow

**Files:**
- Modify: `app/siswa/pembayaran/_utils/use-student-payment-page.ts`
- Modify: `app/siswa/pembayaran/page.tsx`
- Modify: `app/siswa/pembayaran/_components/instruction-view.tsx`
- Modify: `lib/i18n/dictionaries/student/pembayaran.ts`

For QRIS selection, open the existing instruction screen and fetch the tenant QR image. Show amount/proof controls before an attempt exists; validate amount and optional image, submit multipart, refresh detail and show the pending-verification state. Preserve the existing polling and paid transition for persisted attempts. Keep VA behavior unchanged.

### Verification

Run the repository lint command and production build if available. Do not change `bun.lock`.
