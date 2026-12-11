"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  ScanLine,
  Ticket,
  Timer,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useTranslation } from "@/store/i18n-store";
import {
  formatMerchPrice,
  getOrderItemDetailLine,
  getOrderItemImageCandidates,
  getOrderItemName,
  getOrderItems,
  getOrderItemSubtotal,
  getOrderQrisSrc,
  getOrderTotal,
  getQrisPhotoUrl,
  normalizeOrderStatus,
} from "@/lib/api/marketplace/marketplace.catalog";
import {
  useCancelMarketplaceOrder,
  useMarketplaceOrder,
  useMarketplaceQris,
} from "@/lib/api/marketplace/use-marketplace";
import { ProductImage } from "@/components/features/merchandise/product-image";
import { PaymentSuccessMark } from "../../_components/payment-success-mark";
import { useSectionBack } from "@/lib/nav/use-section-back";

export default function MerchandisePaymentPage() {
  const params = useParams<{ orderId: string }>();
  const router = useRouter();
  const { goBack } = useSectionBack();
  const { t, lang } = useTranslation();
  const orderId = params.orderId;
  const { data: order, isLoading } = useMarketplaceOrder(orderId);
  const cancelOrder = useCancelMarketplaceOrder();
  const [copied, setCopied] = useState(false);

  const phase = normalizeOrderStatus(order?.status);
  const canCancelOrder = order?.status?.trim().toLowerCase() === "pending";
  const total = getOrderTotal(order);
  const { data: qris } = useMarketplaceQris(
    Boolean(order) && phase === "waiting",
  );
  const qrisSrc = getQrisPhotoUrl(qris) || getOrderQrisSrc(order);
  const orderNumber = order?.order_number?.trim() || "";
  const goStore = () => router.push("/siswa/merchandise");

  const copyAmount = async () => {
    try {
      await navigator.clipboard.writeText(String(total));
      setCopied(true);
      toast.success(t("student_merch_pay_copied"));
      setTimeout(() => setCopied(false), 2200);
    } catch {
      toast.error(t("student_merch_pay_copy"));
    }
  };

  const handleCancel = async () => {
    if (!orderId) return;
    try {
      await cancelOrder.mutateAsync(orderId);
      toast.success(t("student_merch_pay_cancel_ok"));
    } catch {
      toast.error(t("student_merch_pay_cancel_error"));
    }
  };

  const headerTitle =
    phase === "paid"
      ? t("student_merch_pay_done_title")
      : phase === "cancelled"
        ? t("student_merch_pay_cancelled")
        : t("student_merch_pay_title");

  return (
    <div className="flex flex-col w-full min-h-screen bg-[#f8f7ff] text-slate-800">
      <div className="bg-[#f8f7ff]/90 backdrop-blur-md px-4 pt-6 pb-3 sticky top-0 z-30 flex items-center justify-between">
        <button
          onClick={goBack}
          className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm active:scale-95 transition"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5 text-slate-700" />
        </button>
        <h1 className="text-[16px] font-bold text-slate-900">{headerTitle}</h1>
        {phase === "waiting" ? (
          <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[#4f46e5] shadow-sm">
            <ScanLine className="w-5 h-5" />
          </div>
        ) : (
          <div className="w-10" />
        )}
      </div>

      <div className="px-4 max-w-lg mx-auto w-full flex-1 flex flex-col pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {isLoading ? (
          <div className="bg-white rounded-[24px] border border-slate-100 p-8 animate-pulse h-80" />
        ) : !order ? (
          <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm p-8 text-center">
            <XCircle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h2 className="text-base font-black text-slate-800">
              {t("student_merch_pay_missing")}
            </h2>
            <p className="text-sm text-slate-500 mt-1 leading-relaxed">
              {t("student_merch_pay_missing_desc")}
            </p>
            <button
              onClick={goStore}
              className="mt-5 h-11 px-6 rounded-full bg-[#4f46e5] text-white text-sm font-bold active:scale-95"
            >
              {t("student_merch_pay_back_home")}
            </button>
          </div>
        ) : phase === "paid" ? (
          <>
            <div className="flex flex-col items-center text-center pt-4 pb-6">
              <PaymentSuccessMark />
              <h2 className="mt-6 text-[28px] leading-none font-black tracking-tight text-slate-950">
                {t("student_merch_pay_congrats")}
              </h2>
              <p className="mt-3 max-w-[280px] text-sm leading-relaxed text-slate-500">
                {t("student_merch_pay_paid_desc")}
              </p>
            </div>

            <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-4 py-3.5 space-y-2.5">
                {orderNumber ? (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-500">{t("student_merch_pay_order_no")}</span>
                    <span className="text-sm font-bold text-slate-900 truncate">{orderNumber}</span>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-slate-500">{t("student_merch_cart_total")}</span>
                  <span className="text-sm font-black text-[#4f46e5]">{formatMerchPrice(total, lang)}</span>
                </div>
              </div>
              <div className="border-t border-slate-100 px-4 py-3 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {t("student_merch_pay_order")}
                </p>
                {getOrderItems(order).map((item, index) => (
                  <div
                    key={item.id || `${item.marketplace_product_id}-${index}`}
                    className="flex items-center gap-3"
                  >
                    <div className="w-12 h-12 rounded-2xl overflow-hidden bg-[#f3f1ff] border border-slate-100 shrink-0">
                      <ProductImage
                        path={getOrderItemImageCandidates(item)}
                        alt={getOrderItemName(item, lang)}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {getOrderItemName(item, lang)}
                      </p>
                      <p className="text-xs text-slate-500">{getOrderItemDetailLine(item)}</p>
                    </div>
                    <p className="text-sm font-black text-slate-900">
                      {formatMerchPrice(getOrderItemSubtotal(item), lang)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-auto pt-6">
              <button
                onClick={goStore}
                className="w-full h-[52px] rounded-full bg-[#4f46e5] hover:bg-[#4338ca] text-white font-bold text-sm shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition"
              >
                {t("student_merch_pay_back_home")}
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-4 pb-4">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                phase === "cancelled"
                  ? "bg-slate-100 border-slate-200 text-slate-500"
                  : "bg-amber-50 border-amber-200 text-amber-700"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  phase === "cancelled" ? "bg-slate-400" : "bg-amber-500 animate-pulse"
                }`}
              />
              {phase === "cancelled"
                ? t("student_merch_pay_cancelled")
                : t("student_merch_pay_waiting")}
            </div>

            {phase === "cancelled" ? (
              <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm p-6 text-center space-y-3">
                <h2 className="text-lg font-black text-slate-900">
                  {t("student_merch_pay_cancelled")}
                </h2>
                {orderNumber ? (
                  <p className="text-xs font-semibold text-slate-500">{orderNumber}</p>
                ) : null}
                <button
                  onClick={goStore}
                  className="w-full h-[52px] rounded-full bg-slate-900 text-white font-bold text-sm active:scale-[0.98]"
                >
                  {t("student_merch_pay_back_home")}
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-[28px] border border-slate-100 shadow-sm overflow-hidden">
                <div className="px-5 pt-5 pb-4 flex items-start justify-between gap-3 bg-[linear-gradient(180deg,#eef2ff_0%,#ffffff_70%)]">
                  <div>
                    <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#4f46e5]">
                      {orderNumber || "Akademi Store · QRIS"}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {t("student_merch_pay_amount")}
                    </p>
                    <p className="text-[28px] leading-none font-black text-slate-950 mt-1">
                      {formatMerchPrice(total, lang)}
                    </p>
                  </div>
                  <button
                    onClick={copyAmount}
                    className="h-9 px-3 rounded-full bg-white border border-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 active:scale-95"
                  >
                    {copied ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copied
                      ? t("student_merch_pay_copied")
                      : t("student_merch_pay_copy")}
                  </button>
                </div>

                <div className="relative h-4 bg-[#f8f7ff]">
                  <span className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#f8f7ff]" />
                  <span className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#f8f7ff]" />
                  <span className="block border-t border-dashed border-slate-200 mx-6 relative top-2" />
                </div>

                <div className="px-5 py-5 text-center space-y-3">
                  <div className="inline-block bg-white p-3 rounded-[22px] border border-slate-100 shadow-[0_8px_24px_rgba(79,70,229,0.08)]">
                    <img
                      src={qrisSrc}
                      alt="QRIS Liga Top Skor"
                      className="w-[210px] h-[210px] object-contain"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed max-w-[280px] mx-auto">
                    {t("student_merch_pay_qris_hint")}
                  </p>
                  <p className="text-[11px] font-semibold text-[#4f46e5] leading-relaxed max-w-[280px] mx-auto">
                    {t("student_merch_pay_amount_hint")}
                  </p>
                </div>
              </div>
            )}

            {phase === "waiting" && (
              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    n: "01",
                    label: t("student_merch_pay_step_scan"),
                    icon: ScanLine,
                  },
                  {
                    n: "02",
                    label: t("student_merch_pay_step_amount"),
                    icon: Ticket,
                  },
                  {
                    n: "03",
                    label: t("student_merch_pay_step_wait"),
                    icon: Timer,
                  },
                ].map((step) => (
                  <div
                    key={step.n}
                    className="bg-white rounded-[18px] border border-slate-100 p-3 text-center"
                  >
                    <p className="text-[10px] font-black text-[#4f46e5]">
                      {step.n}
                    </p>
                    <step.icon className="w-4 h-4 text-slate-700 mx-auto my-1.5" />
                    <p className="text-[10px] font-semibold text-slate-600 leading-tight">
                      {step.label}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm p-4 space-y-3">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {t("student_merch_pay_order")}
              </p>
              {getOrderItems(order).map((item, index) => (
                <div
                  key={item.id || `${item.marketplace_product_id}-${index}`}
                  className="flex items-center gap-3"
                >
                  <div className="w-12 h-12 rounded-2xl overflow-hidden bg-[#f3f1ff] border border-slate-100 shrink-0">
                    <ProductImage
                      path={getOrderItemImageCandidates(item)}
                      alt={getOrderItemName(item, lang)}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {getOrderItemName(item, lang)}
                    </p>
                    <p className="text-xs text-slate-500">{getOrderItemDetailLine(item)}</p>
                  </div>
                  <p className="text-sm font-black text-slate-900">
                    {formatMerchPrice(getOrderItemSubtotal(item), lang)}
                  </p>
                </div>
              ))}
            </div>

            {canCancelOrder && (
              <>
                <p className="text-[11px] text-center text-slate-400">
                  {t("student_merch_pay_polling")}
                </p>
                <button
                  onClick={handleCancel}
                  disabled={cancelOrder.isPending}
                  className="w-full h-12 rounded-full bg-white border border-slate-200 text-slate-600 font-bold text-sm active:scale-[0.98] disabled:opacity-60"
                >
                  {t("student_merch_pay_cancel")}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <MobileDock />
    </div>
  );
}
