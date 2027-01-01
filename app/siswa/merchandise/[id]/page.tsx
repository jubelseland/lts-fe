"use client";

import React, { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Heart, Minus, Plus, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/store/i18n-store";
import { cn } from "@/lib/utils";
import {
  useAddMarketplaceCartItem,
  useMarketplaceFavorites,
  useMarketplaceProduct,
  useMarketplaceProducts,
  useToggleMarketplaceFavorite,
} from "@/lib/api/marketplace/use-marketplace";
import { formatPrice } from "../_utils/format-price";
import { marketplaceErrorMessage, pickLocalized } from "@/lib/api/marketplace/marketplace.catalog";
import { AnnouncementRichText } from "@/components/features/announcements/announcement-rich-text";
import { nextPickedSize } from "@/lib/api/marketplace/marketplace.sizes";
import {
  buildAddCartPayload,
  optionSizeChoices,
  selectedOptionPrice,
  selectedOptionSizeLabel,
  selectedOptionStock,
  sizePickerHeadingKey,
  toCardProduct,
  toProductView,
} from "../_utils/product-view";
import { ProductImage } from "../_components/product-image";
import { useSectionBack } from "@/lib/nav/use-section-back";

export default function MerchandiseDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { goBack } = useSectionBack();
  const { lang, t } = useTranslation();
  const { data: rawProduct, isLoading } = useMarketplaceProduct(params.id);
  const { data: catalog = [] } = useMarketplaceProducts();
  const productView = rawProduct ? toProductView(rawProduct, lang) : null;
  const product = productView?.card;
  const addCartItem = useAddMarketplaceCartItem();
  const toggleFavorite = useToggleMarketplaceFavorite();
  const { data: favorites = [] } = useMarketplaceFavorites();

  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedOption, setSelectedOption] = useState(0);
  const [qty, setQty] = useState(1);
  const [expanded, setExpanded] = useState(false);
  const isFav = Boolean(
    product && (favorites.some((item) => item.id === product.id) || rawProduct?.is_favorite),
  );

  const activeOption = productView?.options[selectedOption];
  const sizes = optionSizeChoices(activeOption);
  const unitPrice = selectedOptionPrice(activeOption, selectedSize);
  const displayStock = selectedOptionStock(activeOption, selectedSize);
  const heroPath = activeOption?.imagePath || product?.imagePath;
  const related = useMemo(
    () =>
      catalog
        .filter((item) => item.id !== params.id)
        .slice(0, 2)
        .map((item) => toCardProduct(item, lang)),
    [catalog, lang, params.id],
  );

  React.useEffect(() => {
    const next = optionSizeChoices(activeOption);
    setSelectedSize((current) => nextPickedSize(next, current));
  }, [activeOption?.id]);

  React.useEffect(() => {
    setQty((value) => Math.min(value, Math.max(1, displayStock || 1)));
  }, [displayStock]);

  if (isLoading && !product) {
    return (
      <div className="min-h-screen bg-[#f8f7ff] pb-8">
        <div className="sticky top-0 z-30 bg-[#f8f7ff]/90 backdrop-blur-md px-4 py-3 flex items-center justify-between">
          <div className="w-10 h-10 rounded-full bg-white border border-slate-200" />
          <div className="h-4 w-20 rounded bg-slate-200" />
          <div className="w-10 h-10 rounded-full bg-white border border-slate-200" />
        </div>
        <div className="px-4 max-w-lg mx-auto space-y-4">
          <div className="aspect-[1.05] rounded-[24px] bg-white border border-slate-100 animate-pulse" />
          <div className="h-56 rounded-[28px] bg-white border border-slate-100 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!product || !productView) {
    return (
      <div className="min-h-screen bg-[#f8f7ff] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-sm font-bold text-slate-700">
          {t("student_merch_not_found")}
        </p>
        <button
          onClick={() => router.push("/siswa/merchandise")}
          className="mt-3 px-5 py-2.5 rounded-full bg-slate-900 text-white text-sm font-semibold"
        >
          {t("student_merch_pay_back_store")}
        </button>
      </div>
    );
  }

  const fmt = (n: number) => formatPrice(n, lang);
  const price = unitPrice * qty;
  const displayName =
    (productView.options.length > 1 && activeOption?.kind === "variant"
      ? activeOption.name
      : product.shortName);
  // `product.description` sudah teks polos; tampilan memakai HTML asli dari admin.
  const descriptionHtml = rawProduct ? pickLocalized(rawProduct.description, lang) : "";
  const longDescription = (product.description?.trim().length ?? 0) > 140;

  const canAdd = displayStock > 0;

  const handleAdd = async () => {
    if (!activeOption) return false;
    if (displayStock <= 0) {
      toast.error("Stok tidak cukup.");
      return false;
    }
    const next = buildAddCartPayload(product.id, activeOption, selectedSize, qty);
    if (!next.ok) {
      toast.error(t("student_merch_pick_size"));
      return false;
    }
    try {
      await addCartItem.mutateAsync(next.payload);
    } catch (error) {
      toast.error(marketplaceErrorMessage(error, t("student_merch_cart_add_error")));
      return false;
    }
    toast.success(t("student_merch_added_cart"), {
      description: [
        displayName,
        selectedOptionSizeLabel(activeOption, selectedSize, productView.sizeScheme),
        `x${qty}`,
      ]
        .filter(Boolean)
        .join(" • "),
    });
    return true;
  };

  const handleBuy = async () => {
    if (!(await handleAdd())) return;
    router.push("/siswa/keranjang");
  };

  return (
    <div className="min-h-screen bg-[#f8f7ff] pb-8">
      <div className="sticky top-0 z-30 bg-[#f8f7ff]/90 backdrop-blur-md px-4 py-3 flex items-center justify-between">
        <button
          onClick={goBack}
          className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center active:scale-95 transition shadow-sm"
        >
          <ArrowLeft className="w-5 h-5 text-slate-700" />
        </button>
        <h1 className="text-[16px] font-bold text-slate-900">{t("student_merch_details")}</h1>
        <button
          onClick={() => {
            toggleFavorite.mutate(
              { productId: product.id, favorite: isFav },
              {
                onSuccess: () =>
                  toast.success(isFav ? t("student_merch_fav_removed") : t("student_merch_fav_added")),
                onError: (error) =>
                  toast.error(error instanceof Error ? error.message : t("student_merch_fav_error")),
              },
            );
          }}
          className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center border shadow-sm active:scale-95 transition",
            isFav
              ? "bg-white border-red-200 text-red-500"
              : "bg-white border-slate-200 text-slate-400",
          )}
        >
          <Heart className={cn("w-5 h-5", isFav && "fill-red-500")} />
        </button>
      </div>

      <div className="px-4 max-w-lg mx-auto">
        <div className="relative bg-[#eef0f6] rounded-[24px] overflow-hidden border border-white shadow-sm">
          <div className="aspect-[1.05] relative">
            <ProductImage
              path={heroPath}
              alt={activeOption?.name || product.name}
              labeled
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="bg-white rounded-[28px] border border-slate-100 shadow-sm mt-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-black text-slate-900 leading-tight">
                {displayName}
              </h2>
              <p className="text-sm text-slate-500">
                {product.category}
                {typeof displayStock === "number" && (
                  <span className="text-slate-400"> · {t("student_merch_stock")} {displayStock}</span>
                )}
              </p>
            </div>
            {(product.variantCount ?? 0) > 0 && (
              <span className="shrink-0 text-[11px] font-bold text-[#4f46e5] bg-[#ede9fe] border border-[#ddd6fe] px-2.5 py-1 rounded-full">
                {product.variantCount} {t("student_merch_variant").toLowerCase()}
              </span>
            )}
          </div>

          {(() => {
            const original = product.originalPrice;
            const hasDiscount = !!original && original > unitPrice;
            const percent = hasDiscount
              ? Math.round(((original - unitPrice) / original) * 100)
              : 0;
            const saving = hasDiscount ? original - unitPrice : 0;
            return (
              <div className="mt-3 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {hasDiscount ? (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[18px] font-black text-slate-900 leading-none">
                          {fmt(unitPrice)}
                        </span>
                        <span className="text-[13px] font-medium text-slate-400 line-through">
                          {fmt(original!)}
                        </span>
                        <span className="inline-flex items-center rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">
                          -{percent}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] font-semibold text-emerald-600">
                        {t("student_merch_save_amount")} {fmt(saving)} • {t("student_merch_discount")} {percent}%
                      </p>
                    </>
                  ) : (
                    <span className="text-[18px] font-black text-slate-900 leading-none">
                      {fmt(unitPrice)}
                    </span>
                  )}
                </div>
                {productView.options.length > 1 && (
                <div className="flex items-center gap-2 shrink-0 pt-1">
                  {productView.options.map((option, i) => (
                    <button
                      key={option.id}
                      onClick={() => setSelectedOption(i)}
                      className={cn(
                        "w-10 h-10 rounded-full overflow-hidden border-2 transition bg-[#f3f1ff]",
                        selectedOption === i
                          ? "border-slate-900 scale-110"
                          : "border-white shadow-sm",
                      )}
                      aria-label={option.name}
                    >
                      <ProductImage
                        path={option.imagePath}
                        alt={option.name}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
                )}
              </div>
            );
          })()}

          {sizes.length > 0 && (
          <div className="mt-5">
            <h3 className="text-sm font-bold text-slate-900 mb-2.5">
              {t(sizePickerHeadingKey(productView.sizeScheme))}
              {displayStock != null && (
                <span className="ml-2 text-xs font-semibold text-slate-400">
                  · {t("student_merch_stock")} {displayStock}
                </span>
              )}
            </h3>
            <div className="flex flex-wrap gap-2">
              {sizes.map((s) => {
                const active = selectedSize === s.value;
                return (
                  <button
                    key={s.value}
                    onClick={() => setSelectedSize(s.value)}
                    className={cn(
                      "min-w-9 h-9 px-3 rounded-full text-xs font-bold border transition active:scale-95",
                      active
                        ? "bg-[#ede9fe] border-[#4f46e5] text-[#4f46e5]"
                        : "bg-white border-slate-200 text-slate-600 hover:border-slate-300",
                    )}
                  >
                      {s.label}
                  </button>
                );
              })}
            </div>
          </div>
          )}

          {product.description && (
          <div className="mt-5">
            <h3 className="text-sm font-bold text-slate-900">{t("student_merch_description")}</h3>
            <div className={cn("relative overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] mt-1.5", longDescription && !expanded ? "max-h-[66px]" : "max-h-[260px]")}>
              <AnnouncementRichText content={descriptionHtml || product.description} className="text-slate-500" />
              {longDescription && !expanded && <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white via-white/80 to-transparent pointer-events-none" />}
            </div>
            {longDescription && (
            <button
              onClick={() => setExpanded((v) => !v)}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#4f46e5] hover:text-[#4338ca] active:scale-[0.98] transition"
            >
              {expanded ? t("student_merch_show_less") : t("student_merch_read_more")}
              <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-300", expanded && "rotate-180")} />
            </button>
            )}
          </div>
          )}

          <div className="mt-5 flex items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-full p-1">
              <button
                onClick={() => setQty(Math.max(1, qty - 1))}
                className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center active:scale-95"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center text-sm font-bold">{qty}</span>
              <button
                onClick={() => setQty(Math.min(Math.max(1, displayStock), qty + 1))}
                className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center active:scale-95"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <span className="text-sm font-black text-slate-900 ml-auto">
              {fmt(price)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-5">
            <button
              onClick={handleAdd}
              disabled={!canAdd || addCartItem.isPending}
              className="h-[52px] rounded-full bg-[#ede9fe] border border-[#ddd6fe] text-[#4f46e5] font-bold text-sm active:scale-[0.98] transition disabled:opacity-60"
            >
              {t("student_merch_add_cart_full")}
            </button>
            <button
              onClick={handleBuy}
              disabled={!canAdd || addCartItem.isPending}
              className="h-[52px] rounded-full bg-[#4f46e5] hover:bg-[#4338ca] text-white font-bold text-sm shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition disabled:opacity-60"
            >
              {t("student_merch_buy_now")}
            </button>
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-900">
              {t("student_merch_also_like")}
            </h3>
            <button
              onClick={() => router.push("/siswa/merchandise")}
              className="text-xs font-semibold text-[#4f46e5]"
            >
              {t("student_merch_see_all")}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {related.map((p) => (
                <button
                  key={p.id}
                  onClick={() => router.push(`/siswa/merchandise/${p.id}`)}
                  className="bg-white rounded-[20px] overflow-hidden border border-slate-100 text-left shadow-sm active:scale-[0.98] transition"
                >
                  <div className="aspect-square bg-[#f8f7ff] overflow-hidden">
                    <ProductImage
                      path={p.imagePath}
                      alt={p.name}
                      labeled
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3">
                    <p className="text-xs font-bold text-slate-900 line-clamp-1">
                      {p.shortName}
                    </p>
                    <p className="text-xs font-semibold text-slate-600">
                      {fmt(p.price)}
                    </p>
                  </div>
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
