"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Heart, ShoppingCart, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useTranslation } from "@/store/i18n-store";
import {
  marketplaceQueryKeys,
  useMarketplaceCart,
  useMarketplaceFavorites,
  useToggleMarketplaceFavorite,
} from "@/lib/api/marketplace/use-marketplace";
import { getCartQuantity } from "@/lib/api/marketplace/marketplace.catalog";
import { marketplaceService } from "@/lib/api/marketplace/marketplace.service";
import { useQueryClient } from "@tanstack/react-query";
import type { MarketplaceProduct } from "@/lib/api/marketplace/marketplace.schemas";
import { ProductGrid } from "../_components/product-grid";
import { AddToCartSheet } from "../_components/add-to-cart-sheet";
import { toCardProduct } from "../_utils/product-view";
import { useSectionBack } from "@/lib/nav/use-section-back";

export default function WishlistPage() {
  const router = useRouter();
  const { goBack } = useSectionBack();
  const { t, lang } = useTranslation();
  const queryClient = useQueryClient();
  const [cartProduct, setCartProduct] = useState<MarketplaceProduct | null>(null);
  const { data: favorites = [] } = useMarketplaceFavorites();
  const { data: cart } = useMarketplaceCart();
  const toggleFavorite = useToggleMarketplaceFavorite();
  const count = favorites.length;
  const cartCount = getCartQuantity(cart);

  const products = useMemo(
    () => favorites.map((item) => toCardProduct(item, lang)),
    [favorites, lang],
  );

  const handleAdd = (p: (typeof products)[0]) => {
    if (!p.inStock) {
      toast.error("Stok habis");
      return;
    }
    const raw = favorites.find((item) => item.id === p.id) ?? null;
    if (!raw) return;
    setCartProduct(raw);
  };

  const handleToggle = (id: string) => {
    toggleFavorite.mutate(
      { productId: id, favorite: true },
      {
        onSuccess: () => toast.success("Dihapus dari favorit"),
        onError: (error) => toast.error(error instanceof Error ? error.message : "Gagal mengubah favorit"),
      },
    );
  };

  const handleClear = async () => {
    try {
      await Promise.all(favorites.map((item) => marketplaceService.removeFavorite(item.id)));
      await queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.favorites });
      await queryClient.invalidateQueries({ queryKey: ["marketplace", "products"] });
      toast.success("Favorit dikosongkan");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengosongkan favorit");
    }
  };

  return (
    <div className="flex flex-col w-full min-h-screen bg-[#f8f7ff] text-slate-800 pb-8">
      <div className="bg-white/80 backdrop-blur-xl px-4 py-3.5 sticky top-0 z-30 border-b border-slate-100/80 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={goBack} className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 active:scale-[0.96] transition-colors">
            <ArrowLeft className="w-[18px] h-[18px] stroke-[2.2]" />
          </button>
          <div>
            <h1 className="text-[16px] font-black tracking-tight text-slate-900 leading-none flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-[#4f46e5] fill-[#4f46e5]" />
              {t("student_merch_wishlist_title")}
            </h1>
            <p className="text-[11px] font-medium text-slate-400">
              {count} {t("student_merch_wishlist_count")} • {t("student_merch_wishlist_subtitle")}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {count > 0 && (
            <button
              onClick={handleClear}
              className="w-9 h-9 rounded-full bg-white border border-slate-200 text-slate-500 flex items-center justify-center hover:bg-slate-50 active:scale-95 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button onClick={() => router.push("/siswa/keranjang")} className="relative w-10 h-10 rounded-full bg-[#0f172a] text-white flex items-center justify-center shadow-[0_2px_10px_rgba(15,23,42,0.12)] active:scale-[0.96] transition">
            <ShoppingCart className="w-[18px] h-[18px]" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-[#4f46e5] text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white leading-none">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="px-3 max-w-lg mx-auto w-full pt-4">
        {products.length === 0 ? (
          <div className="bg-white rounded-[24px] p-10 text-center border border-slate-100 mt-6">
            <div className="w-20 h-20 rounded-full bg-[#f8f7ff] border border-slate-100 flex items-center justify-center mx-auto mb-4">
              <Heart className="w-9 h-9 text-slate-300" />
            </div>
            <p className="text-[15px] font-bold text-slate-900">{t("student_merch_wishlist_empty")}</p>
            <p className="text-xs text-slate-500 mt-1 max-w-[240px] mx-auto leading-relaxed">{t("student_merch_wishlist_empty_desc")}</p>
            <button onClick={() => router.push("/siswa/merchandise")} className="mt-6 px-6 py-3 rounded-full bg-[#4f46e5] text-white text-sm font-bold shadow-[0_4px_14px_rgba(79,70,229,0.25)] active:scale-95 transition">
              {t("student_merch_wishlist_browse")}
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between px-1 mb-3">
              <p className="text-xs font-semibold text-slate-500">
                {count} {t("student_merch_wishlist_count")}
              </p>
              <button onClick={handleClear} className="text-xs font-semibold text-red-500 hover:text-red-600">
                {t("student_merch_wishlist_clear")}
              </button>
            </div>
            <ProductGrid
              products={products}
              isFav={() => true}
              onToggleFav={handleToggle}
              onAdd={handleAdd}
              onOpen={(id) => router.push(`/siswa/merchandise/${id}`)}
            />
            <div className="bg-white rounded-[24px] p-4 border border-slate-100 flex items-center justify-between mt-2">
              <div>
                <p className="text-xs font-bold tracking-widest text-[#4f46e5] uppercase">{t("student_merch_wishlist_title")}</p>
                <p className="text-sm font-bold text-slate-900 mt-1">{count} produk tersimpan</p>
                <p className="text-xs text-slate-500">Siap checkout kapan saja</p>
              </div>
              <button onClick={() => router.push("/siswa/merchandise")} className="px-4 py-2.5 rounded-full bg-slate-900 text-white text-xs font-bold active:scale-95 transition">
                + Tambah
              </button>
            </div>
          </>
        )}
      </div>

      <MobileDock />

      <AddToCartSheet
        product={cartProduct}
        open={Boolean(cartProduct)}
        onClose={() => setCartProduct(null)}
      />
    </div>
  );
}
