"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Trash2,
  Heart,
  Minus,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/store/i18n-store";
import { MobileDock } from "@/components/layouts/mobile-dock";
import {
  useClearMarketplaceCart,
  useCreateMarketplaceOrder,
  useMarketplaceCart,
  useRemoveMarketplaceCartItem,
  useUpdateMarketplaceCartItem,
} from "@/lib/api/marketplace/use-marketplace";
import {
  getCartItemImagePath,
  getCartItemName,
  getCartItemPrice,
  getCartItems,
  getCartItemSizeLabel,
  getCartTotal,
  marketplaceErrorMessage,
  toCartCheckoutItem,
} from "@/lib/api/marketplace/marketplace.catalog";
import { ProductImage } from "@/components/features/merchandise/product-image";
import { useSectionBack } from "@/lib/nav/use-section-back";

export default function CartPage() {
  const router = useRouter();
  const { goBack } = useSectionBack();
  const { lang, t } = useTranslation();
  const { data: cart, isLoading, isError, refetch } = useMarketplaceCart();
  const createOrder = useCreateMarketplaceOrder();
  const updateCartItem = useUpdateMarketplaceCartItem();
  const removeCartItem = useRemoveMarketplaceCartItem();
  const clearCart = useClearMarketplaceCart();

  const items = getCartItems(cart);
  const fmt = (n: number) =>
    lang === "id"
      ? new Intl.NumberFormat("id-ID", {
          style: "currency",
          currency: "IDR",
          maximumFractionDigits: 0,
        }).format(n)
      : new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        }).format(Math.round(n / 16000));

  const subtotal = getCartTotal(cart);
  const discountVal = 0;
  const total = Math.max(0, subtotal - discountVal);

  const handleCheckout = async () => {
    if (items.length === 0 || createOrder.isPending) return;
    try {
      const response = await createOrder.mutateAsync({
        items: items.map(toCartCheckoutItem),
      });
      const orderId = response.data?.id;
      if (!orderId) throw new Error("missing-order");
      try {
        await clearCart.mutateAsync();
      } catch {
        // Order already exists; don't block payment if cart clear fails.
      }
      toast.success(t("student_merch_cart_toast_success"), {
        description: t("student_merch_cart_toast_desc"),
      });
      router.push(`/siswa/merchandise/pembayaran/${orderId}`);
    } catch (error) {
      toast.error(t("student_merch_cart_toast_error"), {
        description: marketplaceErrorMessage(error, t("student_merch_cart_toast_error_desc")),
      });
    }
  };

  const showCheckout = !isLoading && !isError && items.length > 0;

  return (
    <div className="flex flex-col w-full min-h-dvh bg-[#f8f7ff] text-slate-800">
      <div className="bg-[#f8f7ff]/90 backdrop-blur-md px-4 pt-6 pb-3 sticky top-0 z-30 flex items-center justify-between">
        <button
          onClick={goBack}
          className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center shadow-sm active:scale-95 transition"
        >
          <ArrowLeft className="w-5 h-5 text-slate-700" />
        </button>
        <h1 className="text-[16px] font-bold text-slate-900">My Cart</h1>
        <button
          onClick={() => router.push("/siswa/merchandise/favorit")}
          className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-400 shadow-sm"
        >
          <Heart className="w-5 h-5" />
        </button>
      </div>

      <div className={`px-4 max-w-lg mx-auto w-full flex-1 space-y-4 ${showCheckout ? "pb-[calc(5.75rem+env(safe-area-inset-bottom))]" : "pb-8"}`}>
        {isLoading ? (
          <div className="bg-white rounded-[24px] border border-slate-100 h-40 animate-pulse" />
        ) : isError ? (
          <div className="bg-white rounded-[24px] border border-slate-100 p-8 text-center">
            <p className="text-sm font-bold text-slate-800">Gagal memuat keranjang</p>
            <p className="text-xs text-slate-500 mt-1">Coba muat ulang. Data keranjang sudah ada di server.</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-5 h-11 px-6 rounded-full bg-[#4f46e5] text-white text-sm font-bold active:scale-95"
            >
              Coba lagi
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center pt-16 pb-10 text-center">
            <div className="w-24 h-24 bg-white rounded-[28px] border border-slate-100 flex items-center justify-center mb-6 shadow-sm">
              <ShoppingBag className="w-10 h-10 text-slate-300" />
            </div>
            <h2 className="text-lg font-black text-slate-800">
              Keranjang Kosong
            </h2>
            <p className="text-sm text-slate-500 max-w-[260px] mt-1 leading-relaxed">
              Belum ada merchandise di keranjang. Yuk jelajahi koleksi eksklusif
              kami.
            </p>
            <button
              onClick={() => router.push("/siswa/merchandise")}
              className="mt-6 bg-[#4f46e5] text-white font-bold px-8 py-3.5 rounded-full hover:bg-[#4338ca] transition active:scale-95"
            >
              Mulai Belanja
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {items.map((item) => {
                const name = getCartItemName(item, lang);
                const size = getCartItemSizeLabel(item);
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-[20px] border border-slate-100 shadow-sm p-3 flex gap-3"
                  >
                    <div className="w-[92px] h-[92px] rounded-[16px] overflow-hidden bg-[#f3f1ff] flex-shrink-0 border border-slate-100">
                      <ProductImage
                        path={getCartItemImagePath(item)}
                        alt={name}
                        labeled
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 py-0.5 flex flex-col">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-[14px] font-bold text-slate-900 leading-tight truncate pr-2">
                            {name}
                          </h3>
                          <p className="text-xs text-slate-500 mt-1 truncate">
                            {[item.variant?.name?.trim(), size].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                        <button
                          onClick={() => removeCartItem.mutate(item.id)}
                          className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-red-500 hover:border-red-200 transition shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between mt-auto">
                        <span className="text-[14px] font-black text-slate-900">
                          {fmt(getCartItemPrice(item))}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() =>
                              updateCartItem.mutate({
                                cartItemId: item.id,
                                quantity: (item.quantity || 1) - 1,
                              })
                            }
                            className="w-7 h-7 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 active:scale-95 transition"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center text-sm font-bold">
                            {item.quantity || 1}
                          </span>
                          <button
                            onClick={() =>
                              updateCartItem.mutate({
                                cartItemId: item.id,
                                quantity: (item.quantity || 1) + 1,
                              })
                            }
                            className="w-7 h-7 rounded-full bg-[#4f46e5] text-white flex items-center justify-center active:scale-95 transition"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white rounded-[24px] border border-slate-100 shadow-sm p-4 space-y-3">
              <div className="space-y-2.5 pt-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Sub Total :</span>
                  <span className="font-semibold text-[#4f46e5]">
                    {fmt(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Discount :</span>
                  <span className="font-semibold text-[#4f46e5]">
                    {discountVal ? `- ${fmt(discountVal)}` : fmt(0)}
                  </span>
                </div>
                <div className="flex justify-between text-sm pt-2 border-t border-slate-100">
                  <span className="font-bold text-slate-800">Total :</span>
                  <span className="font-black text-[#4f46e5]">
                    {fmt(total)}
                  </span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {showCheckout ? (
        <div className="fixed inset-x-0 bottom-0 z-20 bg-[#f8f7ff]/95 backdrop-blur-md px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <div className="max-w-lg mx-auto">
            <button
              type="button"
              onClick={handleCheckout}
              disabled={createOrder.isPending}
              className="w-full h-[52px] rounded-full bg-[#4f46e5] hover:bg-[#4338ca] text-white font-bold text-sm shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition disabled:opacity-70"
            >
              {createOrder.isPending ? "..." : t("student_merch_cart_checkout")}
            </button>
          </div>
        </div>
      ) : null}

      <MobileDock />
    </div>
  );
}
