"use client";

import { Printer } from "lucide-react";
import { toast } from "sonner";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { useSsbProfile } from "@/lib/api/home/use-home";
import {
  buildInvoiceHtml,
  formatIdr,
  formatPaymentDate,
  getBillPayAmount,
  getBillTitle,
  triggerBlobDownload,
} from "@/lib/api/payments/payments.catalog";
import type { StudentBill } from "@/lib/api/payments/payments.schemas";
import { useTranslation } from "@/store/i18n-store";

interface InvoiceSheetProps {
  bill: StudentBill | null;
  methodLabel?: string;
  open: boolean;
  onClose: () => void;
}

/** Cetak lewat iframe tersembunyi supaya dokumen tetap memakai tata letak kertas, bukan tampilan aplikasi. */
function printHtmlDocument(html: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0";
  document.body.appendChild(frame);

  const doc = frame.contentWindow?.document;
  if (!doc) {
    frame.remove();
    return false;
  }

  let printed = false;
  const print = () => {
    if (printed) return;
    printed = true;
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    window.setTimeout(() => frame.remove(), 60_000);
  };

  frame.onload = print;
  doc.open();
  doc.write(html);
  doc.close();
  // Sebagian browser tidak memicu onload untuk dokumen hasil document.write.
  window.setTimeout(print, 600);
  return true;
}

export function InvoiceSheet({ bill, methodLabel, open, onClose }: InvoiceSheetProps) {
  const { t, lang } = useTranslation();
  const { data: ssbProfile } = useSsbProfile();

  const rawTenantName = ssbProfile?.name?.trim() || "";
  const tenantName =
    !rawTenantName || rawTenantName.toLowerCase().includes("binna")
      ? "Liga TopSkor"
      : rawTenantName.replace(/\bSSB\b/g, "Akademi");
  const rawLogo = ssbProfile?.image?.trim() || "";
  const tenantLogo =
    !rawLogo || rawLogo.toLowerCase().includes("binna") ? "/images/logo-lts.png" : rawLogo;

  const title = bill ? getBillTitle(bill, lang) : "";
  const amount = bill ? getBillPayAmount(bill) : 0;
  const issuedLabel = bill ? formatPaymentDate(bill.issued_at, lang) : "";
  const dueLabel = bill ? formatPaymentDate(bill.due_date, lang) : "";

  const handlePrint = () => {
    if (!bill) return;

    const html = buildInvoiceHtml(bill, {
      lang,
      tenantName,
      tenantLogo,
      methodLabel,
    });

    if (printHtmlDocument(html)) return;

    triggerBlobDownload(
      new Blob([html], { type: "text/html;charset=utf-8" }),
      `tagihan-${bill.invoice_number || bill.id}.html`,
    );
    toast.success(t("student_spp_invoice_downloaded"));
  };

  return (
    <BottomSheet open={open} onClose={onClose} labelledBy="invoice-sheet-title">
      <div className="space-y-4 pb-2">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            {t("student_spp_invoice_title")}
          </p>
          <h2 id="invoice-sheet-title" className="mt-1 text-base font-bold text-slate-900">
            {title}
          </h2>
        </div>

        {bill ? (
          <article className="overflow-hidden rounded-[24px] border border-slate-200/80 bg-white shadow-[0_10px_30px_rgba(15,23,42,0.06)]">
            <header className="flex items-start justify-between gap-3 border-b border-slate-900/80 px-5 pt-5 pb-4">
              <div className="flex min-w-0 items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={tenantLogo}
                  alt={tenantName}
                  className="size-10 shrink-0 rounded-lg border border-slate-200 object-contain"
                />
                <p className="min-w-0 truncate text-[13px] font-bold tracking-wide text-slate-900 uppercase">
                  {tenantName}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="border-b-2 border-slate-900 pb-0.5 text-lg font-extrabold tracking-[0.18em] text-slate-900 uppercase">
                  {t("student_spp_invoice_heading")}
                </p>
                <p className="mt-1 text-[10px] tracking-wider text-slate-500">
                  {bill.invoice_number || "-"}
                </p>
              </div>
            </header>

            <div className="flex items-center justify-between gap-3 bg-slate-50 px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  {t("student_spp_wallet_label")}
                </p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                  {formatIdr(amount)}
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold tracking-wider text-amber-600 uppercase">
                {t("student_spp_invoice_unpaid")}
              </span>
            </div>

            <dl className="divide-y divide-slate-100 px-5">
              <InvoiceRow
                label={t("student_spp_invoice_billed_to")}
                value={bill.student?.name || "-"}
              />
              <InvoiceRow
                label={t("student_spp_invoice_for")}
                value={
                  bill.bill_type?.name ? `${title} (${bill.bill_type.name})` : title || "-"
                }
              />
              {issuedLabel ? (
                <InvoiceRow label={t("student_spp_invoice_issued")} value={issuedLabel} />
              ) : null}
              <InvoiceRow label={t("student_spp_invoice_due")} value={dueLabel || "-"} />
              {methodLabel ? (
                <InvoiceRow label={t("student_spp_invoice_method")} value={methodLabel} />
              ) : null}
            </dl>

            <p className="px-5 py-4 text-[11px] leading-relaxed text-slate-400 italic">
              {t("student_spp_invoice_unpaid_note")}
            </p>
          </article>
        ) : null}

        <button
          type="button"
          onClick={handlePrint}
          disabled={!bill}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3.5 text-sm font-semibold text-white disabled:opacity-70"
        >
          <Printer className="h-4 w-4" />
          {t("student_spp_invoice_print")}
        </button>
      </div>
    </BottomSheet>
  );
}

function InvoiceRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="shrink-0 text-xs text-slate-400">{label}</dt>
      <dd className="max-w-[62%] text-right text-xs font-semibold text-slate-800">{value}</dd>
    </div>
  );
}
