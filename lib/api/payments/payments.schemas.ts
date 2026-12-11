import { z } from "zod";

const idSchema = z.union([z.string(), z.number()]).transform(String);
const nullableStringSchema = z.string().nullable().optional();
const moneySchema = z.preprocess((value) => {
  if (value == null || value === "") return 0;
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isFinite(amount) ? amount : 0;
}, z.number());

const optionalMoneySchema = z.preprocess((value) => {
  if (value == null || value === "") return undefined;
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isFinite(amount) ? amount : undefined;
}, z.number().optional());

export const localizedTextSchema = z
  .union([
    z.string(),
    z
      .object({
        id: z.string().nullable().optional(),
        en: z.string().nullable().optional(),
      })
      .passthrough(),
  ])
  .nullable()
  .optional();

export const paymentChannelSchema = z.string().trim().min(1);

export const studentPaymentMethodSchema = z
  .object({
    id: idSchema,
    code: nullableStringSchema,
    name: nullableStringSchema,
    sort_order: optionalMoneySchema,
  })
  .passthrough();

export const billStudentSchema = z
  .object({
    id: idSchema,
    name: nullableStringSchema,
  })
  .passthrough();

export const billTypeSchema = z
  .object({
    id: idSchema.optional(),
    name: nullableStringSchema,
    code: nullableStringSchema,
  })
  .passthrough();

export const studentVirtualAccountSchema = z
  .object({
    bank: nullableStringSchema,
    number: nullableStringSchema,
    name: nullableStringSchema,
    status: nullableStringSchema,
    expires_at: nullableStringSchema,
  })
  .passthrough();

export const studentBillSchema = z
  .object({
    id: idSchema,
    invoice_number: nullableStringSchema,
    tenant_id: idSchema.nullable().optional(),
    student_id: idSchema.nullable().optional(),
    bill_type_id: idSchema.nullable().optional(),
    title: localizedTextSchema,
    original_amount: moneySchema,
    discount_amount: moneySchema,
    amount_due: moneySchema,
    total_paid: moneySchema,
    outstanding_amount: moneySchema,
    issued_at: nullableStringSchema,
    due_date: nullableStringSchema,
    status: nullableStringSchema,
    status_code: nullableStringSchema,
    payment_status: nullableStringSchema,
    payment_attempt_status: nullableStringSchema,
    latest_operation: nullableStringSchema,
    latest_operation_status: nullableStringSchema,
    provider_response_code: nullableStringSchema,
    provider_response_message: nullableStringSchema,
    virtual_account: studentVirtualAccountSchema.nullable().optional(),
    notes: localizedTextSchema,
    receipt_available: z.boolean().optional().default(false),
    receipt_url: nullableStringSchema,
    download_url: nullableStringSchema,
    student: billStudentSchema.nullable().optional(),
    bill_type: billTypeSchema.nullable().optional(),
  })
  .passthrough();

export const studentPaymentAttemptSchema = z
  .object({
    id: idSchema,
    finance_bill_id: idSchema.nullable().optional(),
    invoice_number: nullableStringSchema,
    provider: nullableStringSchema,
    channel: nullableStringSchema,
    payment_method_id: nullableStringSchema,
    payment_method: studentPaymentMethodSchema.nullable().optional(),
    external_reference: nullableStringSchema,
    idempotency_key: nullableStringSchema,
    amount: optionalMoneySchema,
    status: nullableStringSchema,
    status_code: nullableStringSchema,
    rejection_reason: nullableStringSchema,
    expires_at: nullableStringSchema,
    payment_id: nullableStringSchema,
  })
  .passthrough();

export const studentPaymentSchema = z
  .object({
    id: idSchema,
    finance_bill_id: idSchema.nullable().optional(),
    payment_attempt_id: idSchema.nullable().optional(),
    amount_paid: optionalMoneySchema,
    amount: optionalMoneySchema,
    fee_amount: optionalMoneySchema,
    paid_at: nullableStringSchema,
    settled_at: nullableStringSchema,
    status: nullableStringSchema,
    status_code: nullableStringSchema,
    channel: nullableStringSchema,
    method: nullableStringSchema,
    payment_method_id: nullableStringSchema,
    payment_method: studentPaymentMethodSchema.nullable().optional(),
    external_reference: nullableStringSchema,
    invoice_number: nullableStringSchema,
    bill: studentBillSchema.nullable().optional(),
  })
  .passthrough();

export const studentBillDetailSchema = studentBillSchema.extend({
  payments: z.array(studentPaymentSchema).optional().default([]),
  payment_attempts: z.array(studentPaymentAttemptSchema).optional().default([]),
});

export const studentBillsSummarySchema = z
  .object({
    outstanding_amount: optionalMoneySchema,
    total_outstanding: optionalMoneySchema,
    outstanding_total: optionalMoneySchema,
    amount_due: optionalMoneySchema,
    total_due: optionalMoneySchema,
    total_unpaid: optionalMoneySchema,
    unpaid_count: optionalMoneySchema,
    pending_count: optionalMoneySchema,
    active_count: optionalMoneySchema,
    issued_count: optionalMoneySchema,
    overdue_count: optionalMoneySchema,
    paid_count: optionalMoneySchema,
    total_paid: optionalMoneySchema,
    bill_count: optionalMoneySchema,
    active_bills: optionalMoneySchema,
  })
  .passthrough();

function asArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (!value || typeof value !== "object") return [];

  const record = value as Record<string, unknown>;
  for (const key of ["data", "items", "bills", "payments", "history", "results"]) {
    if (Array.isArray(record[key])) return record[key] as unknown[];
  }

  return [];
}

export const studentBillListResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.preprocess(asArray, z.array(studentBillSchema)),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentBillDetailResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: studentBillDetailSchema.nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentBillsSummaryResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.preprocess(
      (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {}),
      studentBillsSummarySchema,
    ),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentBillPaymentsResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.preprocess(asArray, z.array(studentPaymentSchema)),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentPaymentHistoryResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.preprocess(asArray, z.array(studentPaymentSchema)),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentPaymentMethodsResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.preprocess(asArray, z.array(studentPaymentMethodSchema)),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentBillQrisQuoteSchema = z
  .object({
    bill_id: idSchema,
    currency: nullableStringSchema,
    outstanding_amount: moneySchema,
    principal_amount: moneySchema,
    payer_fee_amount: moneySchema,
    total_amount: moneySchema,
    qris: z
      .object({
        name: nullableStringSchema,
        merchant_name: nullableStringSchema,
        image_url: nullableStringSchema,
        instructions: nullableStringSchema,
      })
      .passthrough(),
  })
  .passthrough();

export const studentBillQrisQuoteResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: studentBillQrisQuoteSchema,
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentPaymentProofSchema = z
  .object({
    id: idSchema,
    bill_id: idSchema.nullable().optional(),
    status: z.string(),
    principal_amount: moneySchema,
    payer_fee_amount: moneySchema,
    total_amount: moneySchema,
    paid_at: nullableStringSchema,
    reference: nullableStringSchema,
    rejection_reason: nullableStringSchema,
    submitted_at: nullableStringSchema,
    reviewed_at: nullableStringSchema,
  })
  .passthrough();

export const studentPaymentProofResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: studentPaymentProofSchema,
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentPaymentProofListResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.array(studentPaymentProofSchema),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const startStudentBillPaymentResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z
      .object({
        invoice_id: idSchema.optional(),
        invoice_number: nullableStringSchema,
        invoice_status: nullableStringSchema,
        amount: optionalMoneySchema,
        currency: nullableStringSchema,
        total_paid: optionalMoneySchema,
        outstanding_amount: optionalMoneySchema,
        payment_status: nullableStringSchema,
        payment_attempt_status: nullableStringSchema,
        latest_operation: nullableStringSchema,
        latest_operation_status: nullableStringSchema,
        provider_response_code: nullableStringSchema,
        provider_response_message: nullableStringSchema,
        virtual_account: studentVirtualAccountSchema.nullable().optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const studentBillReceiptDataSchema = z
  .object({
    invoice_number: nullableStringSchema,
    receipt_number: nullableStringSchema,
    bill: studentBillSchema.nullable().optional(),
    logo_url: nullableStringSchema,
    receipt_url: nullableStringSchema,
    download_url: nullableStringSchema,
    download_format: nullableStringSchema,
    download_note: nullableStringSchema,
  })
  .passthrough();

export const studentBillReceiptJsonSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: studentBillReceiptDataSchema.nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export type LocalizedText = z.infer<typeof localizedTextSchema>;
export type PaymentChannel = z.infer<typeof paymentChannelSchema>;
export type StudentPaymentMethod = z.infer<typeof studentPaymentMethodSchema>;
export type StudentBill = z.infer<typeof studentBillSchema>;
export type StudentBillDetail = z.infer<typeof studentBillDetailSchema>;
export type StudentPayment = z.infer<typeof studentPaymentSchema>;
export type StudentPaymentAttempt = z.infer<typeof studentPaymentAttemptSchema>;
export type StudentBillsSummary = z.infer<typeof studentBillsSummarySchema>;
export type StudentBillReceipt = z.infer<typeof studentBillReceiptDataSchema>;
export type StartStudentBillPaymentResponse = z.infer<typeof startStudentBillPaymentResponseSchema>;
export type StudentBillQrisQuote = z.infer<typeof studentBillQrisQuoteSchema>;
export type StudentPaymentProof = z.infer<typeof studentPaymentProofSchema>;

/** @deprecated Use StudentBill. Kept so older payment UI types still compile during the bills migration. */
export type PaymentBill = StudentBill;
/** @deprecated Use StudentPayment. */
export type PaymentHistoryItem = StudentPayment;
export type PaymentKind = "spp" | "event" | "other";
export type PaymentMethodType = "bank" | "qris";

export type PaymentMethod = {
  id: string;
  name: string;
  type: PaymentMethodType;
  logo: string;
  va_number?: string | null;
};

export type StudentPayments = {
  pending: StudentBill[];
  history: StudentPayment[];
  methods: PaymentMethod[];
};
