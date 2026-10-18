"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, ReceiptText } from "lucide-react";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useTranslation } from "@/store/i18n-store";
import { useMarketplaceOrders } from "@/lib/api/marketplace/use-marketplace";
import {
  formatMerchPrice,
  getOrderItemImageCandidates,
  getOrderItemName,
  getOrderItems,
  getOrderTotal,
  normalizeOrderStatus,
} from "@/lib/api/marketplace/marketplace.catalog";
import { cn } from "@/lib/utils";
import type { DictionaryKey } from "@/lib/i18n/dictionaries";
import { OrderPhotoStack } from "../_components/order-photo-stack";
import { useSectionBack } from "@/lib/nav/use-section-back";

function orderStatusLabel(
  phase: ReturnType<typeof normalizeOrderStatus>,
  t: (key: DictionaryKey) => string,
) {
  if (phase === "paid") return t("student_merch_orders_status_paid");
  if (phase === "cancelled") return t("student_merch_orders_status_cancelled");
  return t("student_merch_orders_status_waiting");
}

export default function MerchandiseOrdersPage() {
  const router = useRouter();
  const { goBack } = useSectionBack();
  const { t, lang } = useTranslation();
  const { data: orders = [], isLoading, isError, refetch } = useMarketplaceOrders();

  return (
    <div className="flex flex-col w-full min-h-screen bg-[#f8f7ff] text-slate-800 pb-8">
      <div className="bg-white/80 backdrop-blur-xl px-4 py-3.5 sticky top-0 z-30 border-b border-slate-100/80 flex items-center justify-between">
        <button
          onClick={goBack}
          className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 active:scale-[0.96]"
        >
          <ArrowLeft className="w-[18px] h-[18px] stroke-[2.2]" />
        </button>
        <h1 className="text-[16px] font-black text-slate-900">{t("student_merch_orders_title")}</h1>
        <div className="w-9" />
      </div>

      <div className="px-4 pt-4 max-w-lg mx-auto w-full space-y-3">
        {isLoading ? (
          <div className="space-y-3">
            <div className="bg-white rounded-[24px] border border-slate-100 h-[108px] animate-pulse" />
            <div className="bg-white rounded-[24px] border border-slate-100 h-[108px] animate-pulse" />
          </div>
        ) : isError ? (
          <div className="bg-white rounded-[24px] p-8 text-center border border-slate-100 mt-6">
            <p className="text-[15px] font-bold text-slate-900">Gagal memuat riwayat</p>
            <p className="text-xs text-slate-500 mt-1">Pesanan sudah ada di server. Muat ulang halaman ini.</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-6 px-6 py-3 rounded-full bg-[#4f46e5] text-white text-sm font-bold active:scale-95"
            >
              Coba lagi
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white rounded-[24px] p-10 text-center border border-slate-100 mt-6">
            <div className="w-16 h-16 rounded-full bg-[#f8f7ff] border border-slate-100 flex items-center justify-center mx-auto mb-4">
              <ReceiptText className="w-7 h-7 text-slate-300" />
            </div>
            <p className="text-[15px] font-bold text-slate-900">{t("student_merch_orders_empty")}</p>
            <p className="text-xs text-slate-500 mt-1">{t("student_merch_orders_empty_desc")}</p>
            <button
              onClick={() => router.push("/siswa/merchandise")}
              className="mt-6 px-6 py-3 rounded-full bg-[#4f46e5] text-white text-sm font-bold active:scale-95"
            >
              {t("student_merch_wishlist_browse")}
            </button>
          </div>
        ) : (
          orders.map((order) => {
            const phase = normalizeOrderStatus(order.status);
            const items = getOrderItems(order);
            const total = getOrderTotal(order);
            const preview = items[0] ? getOrderItemName(items[0], lang) : "";
            return (
              <button
                key={order.id}
                type="button"
                onClick={() => router.push(`/siswa/merchandise/pembayaran/${order.id}`)}
                className="w-full text-left bg-white rounded-[22px] border border-slate-100 shadow-sm p-3 active:scale-[0.99] transition"
              >
                <div className="flex gap-3">
                  <OrderPhotoStack
                    photos={items.map((item) => ({
                      path: getOrderItemImageCandidates(item),
                      alt: getOrderItemName(item, lang),
                    }))}
                  />
                  <div className="min-w-0 flex-1 flex flex-col">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {t("student_merch_pay_order_no")}
                    </p>
                    <p className="text-sm font-black text-slate-900 truncate">
                      {order.order_number || order.id}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      {items.length} {t("student_merch_orders_items")}
                      {order.created_at
                        ? ` · ${new Date(order.created_at).toLocaleDateString(lang === "en" ? "en-GB" : "id-ID")}`
                        : ""}
                    </p>
                    {preview ? (
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {preview}
                        {items.length > 1 ? ` +${items.length - 1}` : ""}
                      </p>
                    ) : null}
                    <div className="mt-auto pt-2 flex items-center justify-between gap-2">
                      <p className="text-sm font-black text-slate-900">{formatMerchPrice(total, lang)}</p>
                      <span
                        className={cn(
                          "shrink-0 text-[10px] font-bold px-2.5 py-1 rounded-full border",
                          phase === "paid"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                            : phase === "cancelled"
                              ? "bg-slate-100 border-slate-200 text-slate-500"
                              : "bg-amber-50 border-amber-200 text-amber-700",
                        )}
                      >
                        {orderStatusLabel(phase, t)}
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      <MobileDock />
    </div>
  );
}
