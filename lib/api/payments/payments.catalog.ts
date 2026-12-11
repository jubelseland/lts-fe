import type { LanguageCode } from "@/lib/i18n/dictionaries";
import { getLocalizedText } from "@/lib/api/home/home.catalog";
import type {
  StudentBill,
  StudentBillReceipt,
  StudentBillsSummary,
  StudentPayment,
  StudentPaymentAttempt,
  StudentPaymentMethod,
} from "./payments.schemas";

export type BillIconKind = "urgent" | "event" | "spp";
export type PaymentMethodId = "qris" | "va" | "cash" | "transfer" | "credit_card";

export type PaymentChannelOption = {
  id: PaymentMethodId;
  badge: string;
  nameId: string;
  nameEn: string;
  descriptionId: string;
  descriptionEn: string;
};

export type CheckoutPaymentMethod = Omit<PaymentChannelOption, "id"> & {
  id: string;
  kind: string;
  paymentMethodId: string;
};

export const PAYMENT_CHANNELS: PaymentChannelOption[] = [
  {
    id: "qris",
    badge: "QRIS",
    nameId: "QRIS",
    nameEn: "QRIS",
    descriptionId: "Scan DANA, GoPay, OVO, atau m-banking",
    descriptionEn: "Scan with DANA, GoPay, OVO, or m-banking",
  },
  {
    id: "va",
    badge: "VA",
    nameId: "Virtual Account",
    nameEn: "Virtual Account",
    descriptionId: "Transfer bank, dicek admin Akademi",
    descriptionEn: "Bank transfer, verified by Akademi admin",
  },
  {
    id: "transfer",
    badge: "TF",
    nameId: "Transfer Bank",
    nameEn: "Bank Transfer",
    descriptionId: "Transfer ke rekening Akademi, dicek admin",
    descriptionEn: "Transfer to the Akademi account, verified by admin",
  },
  {
    id: "credit_card",
    badge: "CC",
    nameId: "Kartu Kredit",
    nameEn: "Credit Card",
    descriptionId: "Bayar dengan kartu kredit atau debit",
    descriptionEn: "Pay with a credit or debit card",
  },
  {
    id: "cash",
    badge: "CASH",
    nameId: "Uang Tunai",
    nameEn: "Cash",
    descriptionId: "Bayar langsung di sekretariat Akademi",
    descriptionEn: "Pay in person at the Akademi office",
  },
];

const CREDIT_CARD_CODES = new Set(["credit_card", "credit-card", "creditcard", "cc", "card"]);
const VIRTUAL_ACCOUNT_CODES = new Set([
  "va",
  "virtual_account",
  "virtual-account",
  "virtualaccount",
  "btn_va",
  "btn-va",
  "btnva",
]);

function paymentMethodCode(value: string | null | undefined) {
  return String(value || "").trim().toLowerCase();
}

export function normalizePaymentMethodCode(
  code: string | null | undefined,
  name?: string | null,
) {
  const value = paymentMethodCode(code);
  const haystack = `${value} ${paymentMethodCode(name)}`;
  if (
    VIRTUAL_ACCOUNT_CODES.has(value) ||
    /virtual[\s_-]*account|rekening[\s_-]*virtual|btn[\s_-]*va|va[\s_-]*btn/.test(haystack)
  ) {
    return "va";
  }
  if (CREDIT_CARD_CODES.has(value) || /credit|kredit/.test(haystack)) return "credit_card";
  if (value === "bank") return "transfer";
  return value;
}

export function toCheckoutPaymentMethods(
  methods: StudentPaymentMethod[],
): CheckoutPaymentMethod[] {
  const seen = new Set<string>();

  return [...methods]
    .sort((left, right) => (left.sort_order ?? 0) - (right.sort_order ?? 0))
    .flatMap((method) => {
      const code = paymentMethodCode(method.code) || method.id;
      if (!method.id || !code || seen.has(method.id) || seen.has(code)) return [];
      seen.add(method.id);
      seen.add(code);

      const kind = normalizePaymentMethodCode(method.code, method.name);
      const catalog = PAYMENT_CHANNELS.find((item) => item.id === kind);

      return [
        {
          id: code,
          kind,
          badge: catalog?.badge || (method.name || code).slice(0, 4).toUpperCase(),
          nameId: catalog?.nameId || method.name || code,
          nameEn: catalog?.nameEn || method.name || code,
          descriptionId: catalog?.descriptionId || "",
          descriptionEn: catalog?.descriptionEn || "",
          paymentMethodId: method.id,
        },
      ];
    });
}

const PAID_STATUS_CODES = new Set(["paid", "lunas", "settled", "completed", "success"]);
const CANCELLED_STATUS_CODES = new Set(["cancelled", "canceled", "dibatalkan"]);
const APPROVED_ATTEMPT_STATUS_CODES = new Set(["approved", "approve", "disetujui"]);
const OUTSTANDING_STATUS_CODES = new Set([
  "issued",
  "unpaid",
  "pending",
  "partial",
  "overdue",
  "terbit",
  "jatuh_tempo",
]);

function firstNumber(...values: Array<number | null | undefined>) {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) return value;
  }
  return 0;
}

function readRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function firstText(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

export function formatIdr(amount: number) {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export function formatPaymentDate(iso: string | null | undefined, lang: LanguageCode) {
  if (!iso) return "";
  const date = iso.includes("T") ? new Date(iso) : new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(lang === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatPaymentDateShort(iso: string | null | undefined, lang: LanguageCode) {
  if (!iso) return "";
  const date = iso.includes("T") ? new Date(iso) : new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString(lang === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatPaymentDateTime(iso: string | null | undefined, lang: LanguageCode) {
  if (!iso) return "";
  const date = iso.includes("T") ? new Date(iso) : new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(lang === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatVaNumber(raw: string) {
  return raw.replace(/\s/g, "").replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

export function getBillTitle(bill: StudentBill | null | undefined, lang: LanguageCode = "id") {
  if (!bill) return "";
  return (
    getLocalizedText(bill.title, lang) ||
    firstText(bill.bill_type?.name, bill.invoice_number) ||
    "Tagihan"
  );
}

export function getBillNotes(bill: StudentBill | null | undefined, lang: LanguageCode = "id") {
  if (!bill) return "";
  return getLocalizedText(bill.notes, lang);
}

export function isBillPaid(
  bill: Pick<StudentBill, "status" | "status_code" | "payment_status" | "outstanding_amount">,
) {
  if (isBillCancelled(bill)) return false;
  if (bill.outstanding_amount > 0) return false;
  const code = String(bill.status_code || "").trim().toLowerCase();
  const status = String(bill.status || "").trim().toLowerCase();
  return PAID_STATUS_CODES.has(code) || PAID_STATUS_CODES.has(status);
}

export function isBillCancelled(
  bill: Pick<StudentBill, "status" | "status_code" | "payment_status"> | null | undefined,
) {
  if (!bill) return false;
  const code = String(bill.status_code || "").trim().toLowerCase();
  const status = String(bill.status || "").trim().toLowerCase();
  const paymentStatus = String(bill.payment_status || "").trim().toLowerCase();
  return (
    CANCELLED_STATUS_CODES.has(code) ||
    CANCELLED_STATUS_CODES.has(status) ||
    CANCELLED_STATUS_CODES.has(paymentStatus)
  );
}

export function isBillOutstanding(bill: StudentBill) {
  if (isBillCancelled(bill)) return false;
  if (bill.outstanding_amount > 0) return true;
  if (isBillPaid(bill)) return false;
  const code = String(bill.status_code || "").trim().toLowerCase();
  return OUTSTANDING_STATUS_CODES.has(code);
}

export function isPaymentCancelled(payment?: StudentPayment | null) {
  if (!payment) return false;
  const code = String(payment.status_code || "").trim().toLowerCase();
  const status = String(payment.status || "").trim().toLowerCase();
  return (
    CANCELLED_STATUS_CODES.has(code) ||
    CANCELLED_STATUS_CODES.has(status) ||
    isBillCancelled(payment.bill)
  );
}

export function isBillOverdue(bill: StudentBill) {
  if (!isBillOutstanding(bill) || !bill.due_date) return false;
  const due = bill.due_date.includes("T")
    ? new Date(bill.due_date)
    : new Date(`${bill.due_date}T23:59:59`);
  if (Number.isNaN(due.getTime())) return false;
  return due.getTime() < Date.now();
}

/** Sisa hari menuju jatuh tempo. Negatif berarti sudah lewat, null bila tanggalnya tidak ada. */
export function getBillDaysLeft(bill: StudentBill) {
  if (!bill.due_date) return null;
  const due = bill.due_date.includes("T")
    ? new Date(bill.due_date)
    : new Date(`${bill.due_date}T00:00:00`);
  if (Number.isNaN(due.getTime())) return null;

  const atMidnight = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

  return Math.round((atMidnight(due) - atMidnight(new Date())) / 86_400_000);
}

export function getBillPayAmount(bill: StudentBill) {
  return firstNumber(bill.outstanding_amount, bill.amount_due, bill.original_amount);
}

export function sumOutstandingAmount(bills: StudentBill[]) {
  return bills.reduce((sum, bill) => sum + Math.max(0, bill.outstanding_amount || 0), 0);
}

/** @deprecated Use sumOutstandingAmount. */
export function sumPendingAmount(bills: StudentBill[]) {
  return sumOutstandingAmount(bills.filter(isBillOutstanding));
}

export function hasSummaryAmount(summary?: StudentBillsSummary | null) {
  if (!summary) return false;
  return [
    summary.outstanding_amount,
    summary.total_outstanding,
    summary.outstanding_total,
    summary.amount_due,
    summary.total_due,
    summary.total_unpaid,
  ].some((value) => typeof value === "number" && Number.isFinite(value));
}

export function hasSummaryCount(summary?: StudentBillsSummary | null) {
  if (!summary) return false;
  return [
    summary.unpaid_count,
    summary.pending_count,
    summary.active_count,
    summary.issued_count,
    summary.active_bills,
  ].some((value) => typeof value === "number" && Number.isFinite(value));
}

export function getSummaryOutstanding(summary?: StudentBillsSummary | null) {
  if (!summary) return 0;
  return firstNumber(
    summary.outstanding_amount,
    summary.total_outstanding,
    summary.outstanding_total,
    summary.amount_due,
    summary.total_due,
    summary.total_unpaid,
  );
}

export function getSummaryActiveCount(summary?: StudentBillsSummary | null) {
  if (!summary) return 0;
  return firstNumber(
    summary.unpaid_count,
    summary.pending_count,
    summary.active_count,
    summary.issued_count,
    summary.active_bills,
  );
}

export function getBillIconKind(bill: StudentBill): BillIconKind {
  if (isBillOverdue(bill)) return "urgent";

  const haystack = [
    bill.bill_type?.code,
    bill.bill_type?.name,
    getLocalizedText(bill.title, "id"),
    getLocalizedText(bill.title, "en"),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  if (/event|tournament|piala|cup|registrasi|lomba|turnamen/.test(haystack)) {
    return "event";
  }

  return "spp";
}

export function getBillIconTone(bill: StudentBill) {
  if (isBillOverdue(bill)) {
    return "bg-rose-50 text-rose-500 border-rose-100";
  }
  return "bg-sky-50 text-sky-600 border-sky-100";
}

export function getPaymentChannelOption(channel: string | null | undefined) {
  const normalized = normalizePaymentMethodCode(channel);
  return PAYMENT_CHANNELS.find((item) => item.id === normalized) ?? null;
}

export function getPaymentChannelLabel(
  channel: string | null | undefined,
  lang: LanguageCode = "id",
) {
  const option = getPaymentChannelOption(channel);
  if (option) return lang === "en" ? option.nameEn : option.nameId;
  return firstText(channel) || (lang === "en" ? "Payment method" : "Metode pembayaran");
}

export function getPaymentAmount(payment?: StudentPayment | null) {
  if (!payment) return 0;
  const record = payment as StudentPayment & {
    total_paid?: number;
    original_amount?: number;
    outstanding_amount?: number;
  };
  return firstNumber(
    payment.amount_paid,
    payment.amount,
    record.total_paid,
    record.original_amount,
  );
}

export function getPaymentPaidAt(payment?: StudentPayment | null) {
  if (!payment) return "";
  return firstText(payment.paid_at, payment.settled_at);
}

export function getPaymentBillId(payment?: StudentPayment | null) {
  if (!payment) return null;
  const id = firstText(payment.finance_bill_id, payment.bill?.id);
  if (!id || id === "undefined" || id === "null") return null;
  return id;
}

export function getPaymentTitle(payment?: StudentPayment | null, lang: LanguageCode = "id") {
  if (!payment) return "Pembayaran";
  if (payment.bill) return getBillTitle(payment.bill, lang);
  const record = payment as StudentPayment & { title?: unknown };
  return (
    getLocalizedText(record.title, lang) ||
    firstText(payment.invoice_number) ||
    "Pembayaran"
  );
}

export function isPaymentReceiptAvailable(payment?: StudentPayment | null) {
  if (!payment) return false;
  const record = payment as StudentPayment & { receipt_available?: boolean };
  if (payment.bill?.receipt_available || record.receipt_available) return true;
  const code = String(payment.status_code || payment.status || "").trim().toLowerCase();
  return PAID_STATUS_CODES.has(code) && Boolean(getPaymentBillId(payment));
}

export function getReceiptDownloadUrl(receipt?: StudentBillReceipt | null) {
  return (
    firstText(
      receipt?.download_url,
      receipt?.receipt_url,
      receipt?.bill?.download_url,
      receipt?.bill?.receipt_url,
    ) || null
  );
}

export function isAttemptPaid(attempt: StudentPaymentAttempt | null | undefined) {
  if (!attempt) return false;
  const code = String(attempt.status_code || "").trim().toLowerCase();
  return (
    PAID_STATUS_CODES.has(code) ||
    APPROVED_ATTEMPT_STATUS_CODES.has(code)
  );
}

export function getAttemptMethodCode(attempt: StudentPaymentAttempt | null | undefined) {
  if (!attempt) return "";
  const channel = normalizePaymentMethodCode(attempt.channel);
  if (PAYMENT_CHANNELS.some((method) => method.id === channel)) return channel;

  return normalizePaymentMethodCode(
    attempt.payment_method?.code || attempt.channel,
    attempt.payment_method?.name,
  );
}

export function getAttemptInstructionValue(
  attempt: StudentPaymentAttempt | null | undefined,
  ...keys: string[]
) {
  const record = readRecord(attempt);
  if (!record) return "";
  return firstText(...keys.map((key) => record[key]));
}

export function getAttemptPaymentCode(
  attempt: StudentPaymentAttempt | null | undefined,
  bill?: StudentBill | null,
  methodHint?: string | null,
) {
  const methodCode = normalizePaymentMethodCode(methodHint) || getAttemptMethodCode(attempt);
  const isVirtualAccount = methodCode === "va" || attempt?.provider === "btn_snap";

  if (isVirtualAccount) {
    const virtualAccountNumber = firstText(bill?.virtual_account?.number);
    return virtualAccountNumber.replace(/\s+/g, "").toUpperCase();
  }

  const live = getAttemptInstructionValue(
    attempt,
    "payment_code",
    "pay_code",
    "reference_code",
    "va_number",
    "virtual_account",
    "external_reference",
    "account_number",
    "account_no",
  );
  if (live) return live.replace(/\s+/g, "").toUpperCase();

  const seed = firstText(attempt?.id, bill?.invoice_number, bill?.id) || "BINAMULIA";
  const compact = seed.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(-10).padEnd(10, "8");
  return `BM${compact}`;
}

export function formatPaymentCode(code: string) {
  return code.replace(/\s+/g, "").toUpperCase().replace(/(.{4})/g, "$1 ").trim();
}

export function getAttemptVaNumber(attempt: StudentPaymentAttempt | null | undefined) {
  return getAttemptInstructionValue(
    attempt,
    "va_number",
    "virtual_account",
    "account_number",
    "account_no",
  );
}

export function getAttemptQrisSrc(attempt: StudentPaymentAttempt | null | undefined) {
  return getAttemptInstructionValue(
    attempt,
    "qris_url",
    "qr_url",
    "qr_image_url",
    "qr_string",
    "qris",
  );
}

export function todayIsoDate() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function buildNotaHtml(
  bill: StudentBill,
  payments: StudentPayment[],
  lang: LanguageCode = "id",
) {
  const title = getBillTitle(bill, lang);
  const latest = payments[0];
  const amount = formatIdr(bill.total_paid || getPaymentAmount(latest) || bill.amount_due);
  const paidAt =
    formatPaymentDateTime(getPaymentPaidAt(latest) || bill.issued_at, lang) ||
    formatPaymentDate(bill.due_date, lang) ||
    "-";
  const rows = [
    ["Invoice", bill.invoice_number || "-"],
    [lang === "en" ? "Student" : "Siswa", bill.student?.name || "-"],
    [lang === "en" ? "Type" : "Jenis", bill.bill_type?.name || "-"],
    [lang === "en" ? "Paid on" : "Tanggal bayar", paidAt],
    [lang === "en" ? "Method" : "Metode", getPaymentChannelLabel(latest?.channel || latest?.method, lang)],
    [lang === "en" ? "Status" : "Status", bill.status || (lang === "en" ? "Paid" : "Lunas")],
  ];

  const paymentRows = payments
    .map((payment) => {
      const when = formatPaymentDateTime(getPaymentPaidAt(payment), lang) || "-";
      const method = getPaymentChannelLabel(payment.channel || payment.method, lang);
      return `<tr><td>${when}</td><td>${method}</td><td>${formatIdr(getPaymentAmount(payment))}</td></tr>`;
    })
    .join("");

  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="utf-8" />
    <title>${title}</title>
    <style>
      body { font-family: ui-sans-serif, system-ui, sans-serif; color: #0f172a; padding: 32px; }
      h1 { font-size: 20px; margin: 0 0 4px; }
      .muted { color: #64748b; font-size: 12px; }
      .amount { font-size: 28px; font-weight: 700; margin: 16px 0; }
      table { width: 100%; border-collapse: collapse; margin-top: 16px; }
      th, td { text-align: left; padding: 8px 0; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
      td:last-child, th:last-child { text-align: right; }
    </style>
  </head>
  <body>
    <p class="muted">${lang === "en" ? "Payment receipt" : "Kwitansi pembayaran"}</p>
    <h1>${title}</h1>
    <div class="amount">${amount}</div>
    <table>
      ${rows.map(([label, value]) => `<tr><th>${label}</th><td>${value}</td></tr>`).join("")}
    </table>
    ${
      paymentRows
        ? `<h2 style="font-size:14px;margin-top:24px">${lang === "en" ? "Payments" : "Rincian pembayaran"}</h2>
           <table><thead><tr><th>${lang === "en" ? "Date" : "Tanggal"}</th><th>${lang === "en" ? "Method" : "Metode"}</th><th>${lang === "en" ? "Amount" : "Nominal"}</th></tr></thead><tbody>${paymentRows}</tbody></table>`
        : ""
    }
  </body>
</html>`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export interface InvoiceDocumentOptions {
  lang?: LanguageCode;
  tenantName: string;
  tenantLogo?: string | null;
  tenantContact?: string | null;
  methodLabel?: string | null;
  withToolbar?: boolean;
}

/**
 * Dokumen tagihan yang belum dibayar. Tata letaknya sengaja dibuat sama dengan
 * kwitansi dari backend supaya siswa melihat berkas yang konsisten sebelum dan sesudah lunas.
 */
export function buildInvoiceHtml(bill: StudentBill, options: InvoiceDocumentOptions) {
  const lang = options.lang ?? "id";
  const en = lang === "en";
  const withToolbar = options.withToolbar ?? true;

  const title = getBillTitle(bill, lang);
  const amount = getBillPayAmount(bill);
  const invoiceNumber = bill.invoice_number || "-";
  const billType = bill.bill_type?.name || "";
  const dueDate = formatPaymentDate(bill.due_date, lang) || "-";
  const issuedDate = formatPaymentDate(bill.issued_at, lang) || formatPaymentDate(todayIsoDate(), lang);
  const notes = getBillNotes(bill, lang);

  const rows: Array<[string, string]> = [
    [en ? "Billed To" : "Ditagihkan Kepada", `: ${bill.student?.name || "-"}`],
    [en ? "Amount Due" : "Jumlah Tagihan", `<span class="amount">${formatIdr(amount)}</span>`],
    [
      en ? "For Payment Of" : "Untuk Pembayaran",
      `: ${title}${billType ? ` (${billType})` : ""}`,
    ],
    [en ? "Due Date" : "Jatuh Tempo", `: ${dueDate}`],
  ];

  if (options.methodLabel) {
    rows.push([en ? "Payment Method" : "Metode Bayar", `: ${options.methodLabel}`]);
  }

  const detailCells = rows
    .map(
      ([label, value]) =>
        `<div class="detail-label">${escapeHtml(label)}</div><div class="detail-value">${value}</div>`,
    )
    .join("");

  const logo = options.tenantLogo
    ? `<img src="${escapeHtml(options.tenantLogo)}" alt="Logo ${escapeHtml(options.tenantName)}">`
    : escapeHtml(options.tenantName.slice(0, 3));

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(en ? "Invoice" : "Tagihan")} ${escapeHtml(options.tenantName)} — ${escapeHtml(invoiceNumber)}</title>
<style>
  @page { size: 210mm 130mm; margin: 0; }
  :root { color-scheme: light; font-family: "Helvetica Neue", Arial, sans-serif; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #0f172a; background: #f4f6fb; }
  .toolbar { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 16px; color: #fff; background: #0f172a; }
  .toolbar-title { font-size: 13px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
  .toolbar button { padding: 8px 14px; color: #fff; font-size: 13px; font-weight: 600; border: 0; border-radius: 8px; cursor: pointer; background: #2563eb; }
  .paper { position: relative; width: 210mm; min-height: 130mm; margin: 24px auto; overflow: hidden; padding: 16mm 18mm; background: #fff; box-shadow: 0 6px 24px rgba(15, 23, 42, .12); }
  .watermark { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: rgba(15, 23, 42, .04); font-size: 32pt; font-weight: 800; letter-spacing: 6px; text-transform: uppercase; transform: rotate(-22deg); user-select: none; pointer-events: none; }
  .content { position: relative; z-index: 1; height: 100%; }
  .header { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; padding-bottom: 12px; border-bottom: 2px solid #0f172a; }
  .identity { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .logo { display: flex; align-items: center; justify-content: center; flex: 0 0 56px; width: 56px; height: 56px; overflow: hidden; color: #64748b; font-size: 8pt; font-weight: 700; letter-spacing: 1px; text-align: center; text-transform: uppercase; border: 1px solid #cbd5f5; border-radius: 6px; }
  .logo img { width: 100%; height: 100%; object-fit: contain; }
  .tenant-name { color: #0f172a; font-size: 14pt; font-weight: 700; text-transform: uppercase; }
  .tenant-contact { max-width: 350px; margin-top: 2px; color: #64748b; font-size: 9pt; line-height: 1.35; }
  .invoice-heading { text-align: right; }
  .invoice-title { padding-bottom: 2px; color: #0f172a; font-size: 22pt; font-weight: 800; letter-spacing: 4px; text-transform: uppercase; border-bottom: 3px solid #0f172a; }
  .invoice-number { margin-top: 4px; color: #475569; font-size: 9.5pt; letter-spacing: 1px; }
  .invoice-issued { margin-top: 2px; color: #94a3b8; font-size: 9pt; }
  .details { display: grid; grid-template-columns: 180px minmax(0, 1fr); gap: 11px 12px; margin-top: 18px; font-size: 11pt; }
  .detail-label { color: #64748b; }
  .detail-value { color: #0f172a; font-weight: 600; }
  .amount { display: inline-block; padding: 6px 14px; color: #1e3a8a; font-size: 12pt; font-weight: 700; background: #f1f5f9; border: 1px solid #cbd5f5; border-radius: 6px; }
  .unpaid-stamp { position: absolute; top: 38%; right: 8%; padding: 4px 18px; color: rgba(217, 119, 6, .2); font-size: 30pt; font-weight: 900; letter-spacing: 4px; border: 6px solid rgba(217, 119, 6, .2); border-radius: 12px; transform: rotate(-12deg); user-select: none; pointer-events: none; }
  .footer { display: flex; align-items: flex-end; justify-content: space-between; gap: 32px; margin-top: 28px; }
  .note { max-width: 260px; color: #94a3b8; font-size: 8.5pt; font-style: italic; line-height: 1.35; }
  .signature { min-width: 180px; color: #475569; text-align: center; }
  .signature-date { margin-bottom: 36px; font-size: 10pt; }
  .signature-line { border-top: 1px solid #0f172a; }
  .signature-title { padding-top: 4px; color: #0f172a; font-size: 10.5pt; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
  @media (max-width: 850px) {
    .paper { width: auto; height: auto; min-height: 0; margin: 12px; padding: 20px; }
    .header, .footer { flex-direction: column; }
    .invoice-heading { align-self: flex-end; }
    .details { grid-template-columns: 1fr; gap: 4px 0; }
    .detail-label { margin-top: 10px; font-size: 10pt; }
    .unpaid-stamp { position: static; display: inline-block; margin: 22px 0 6px; font-size: 16pt; transform: rotate(-4deg); }
    .footer { margin-top: 12px; align-items: flex-start; }
    .note { max-width: none; }
  }
  @media print {
    body { background: #fff; }
    .no-print { display: none !important; }
    .paper { margin: 0; box-shadow: none; }
  }
</style>
</head>
<body>
${
  withToolbar
    ? `  <div class="toolbar no-print">
    <span class="toolbar-title">${escapeHtml(en ? "Invoice" : "Tagihan Pembayaran")}</span>
    <button type="button" onclick="window.print()">${escapeHtml(en ? "Print / Save PDF" : "Cetak / Simpan PDF")}</button>
  </div>`
    : ""
}
  <main class="paper">
    <div class="watermark">${escapeHtml(options.tenantName)}</div>
    <div class="content">
      <header class="header">
        <div class="identity">
          <div class="logo">${logo}</div>
          <div>
            <div class="tenant-name">${escapeHtml(options.tenantName)}</div>
            ${options.tenantContact ? `<div class="tenant-contact">${escapeHtml(options.tenantContact)}</div>` : ""}
          </div>
        </div>
        <div class="invoice-heading">
          <div class="invoice-title">${escapeHtml(en ? "Invoice" : "Tagihan")}</div>
          <div class="invoice-number">NO: ${escapeHtml(invoiceNumber)}</div>
          <div class="invoice-issued">${escapeHtml(en ? "Issued" : "Diterbitkan")}: ${escapeHtml(issuedDate)}</div>
        </div>
      </header>

      <section class="details">${detailCells}</section>

      <div class="unpaid-stamp">${escapeHtml(en ? "UNPAID" : "BELUM DIBAYAR")}</div>

      <footer class="footer">
        <div class="note">${escapeHtml(
          notes ||
            (en
              ? "This invoice is issued electronically and is not proof of payment. A receipt will be issued once the payment is verified."
              : "Dokumen ini adalah tagihan yang diterbitkan secara elektronik dan bukan bukti pembayaran. Kwitansi terbit setelah pembayaran diverifikasi."),
        )}</div>
        <div class="signature">
          <div class="signature-date">${escapeHtml(issuedDate)}</div>
          <div class="signature-line"></div>
          <div class="signature-title">${escapeHtml(en ? "Akademi Treasurer" : "Bendahara Akademi")}</div>
        </div>
      </footer>
    </div>
  </main>
</body>
</html>`;
}

export function triggerBlobDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
