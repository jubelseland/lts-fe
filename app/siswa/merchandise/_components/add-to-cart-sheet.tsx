"use client";

import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { ProductImage } from "@/components/features/merchandise/product-image";
import { useAddMarketplaceCartItem, useMarketplaceProduct } from "@/lib/api/marketplace/use-marketplace";
import { marketplaceErrorMessage } from "@/lib/api/marketplace/marketplace.catalog";
import { useTranslation } from "@/store/i18n-store";
import { cn } from "@/lib/utils";
import type { MarketplaceProduct } from "@/lib/api/marketplace/marketplace.schemas";
import { formatPrice } from "../_utils/format-price";
import {
  buildAddCartPayload,
  optionSizeKeys,
  selectedOptionPrice,
  selectedOptionStock,
  toProductView,
} from "../_utils/product-view";

export function AddToCartSheet({
  product,
  open,
  onClose,
}: {
  product: MarketplaceProduct | null;
  open: boolean;
  onClose: () => void;
}) {
  const { lang, t } = useTranslation();
  const addCartItem = useAddMarketplaceCartItem();
  const live = useMarketplaceProduct(open ? product?.id : null);
  const source = live.data ?? product;
  const view = source ? toProductView(source, lang) : null;
  const [selectedOption, setSelectedOption] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (!source) return;
    setSelectedOption(0);
    setQty(1);
  }, [source?.id, lang]);

  const activeOption = view?.options[selectedOption];
  const sizes = optionSizeKeys(activeOption);

  useEffect(() => {
    setSelectedSize((current) => {
      if (!sizes.length) return null;
      return current && sizes.includes(current) ? current : (sizes[0] ?? null);
    });
  }, [activeOption?.id]);

  const unitPrice = selectedOptionPrice(activeOption, selectedSize);
  const stock = selectedOptionStock(activeOption, selectedSize);
  const displayName =
    (view?.options.length ?? 0) > 1 && activeOption?.kind === "variant"
      ? activeOption.name
      : (view?.card.shortName ?? "");
  const canAdd =
    Boolean(source && activeOption && stock > 0) &&
    (optionSizeKeys(activeOption).length === 0 || Boolean(selectedSize));

  useEffect(() => {
    setQty((value) => Math.min(value, Math.max(1, stock || 1)));
  }, [stock]);

  const handleAdd = async () => {
    if (!source || !view || !activeOption) return;
    const next = buildAddCartPayload(source.id, activeOption, selectedSize, qty);
    if (!next.ok) {
      toast.error(t("student_merch_pick_size"));
      return;
    }
    try {
      await addCartItem.mutateAsync(next.payload);
    } catch (error) {
      toast.error(marketplaceErrorMessage(error, t("student_merch_cart_toast_error")));
      return;
    }
    toast.success(t("student_merch_added"), {
      description: [displayName, selectedSize, `x${qty}`].filter(Boolean).join(" • "),
    });
    const keepOpen = (view.options.length ?? 0) > 1;
    if (keepOpen) {
      setQty(1);
      return;
    }
    onClose();
  };

  return (
    <BottomSheet open={open} onClose={onClose} labelledBy="add-to-cart-title">
      {view && activeOption && (
        <div className="space-y-4">
          <div className="flex gap-3 pr-8">
            <div className="h-[88px] w-[88px] overflow-hidden rounded-[18px] bg-[#f3f1ff] border border-slate-100 shrink-0">
              <ProductImage
                path={activeOption.imagePath || view.card.imagePath}
                alt={displayName}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p id="add-to-cart-title" className="text-[15px] font-black text-slate-900 leading-tight">
                {displayName}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {view.card.category}
                <span className="text-slate-400"> · {t("student_merch_stock")} {stock}</span>
              </p>
              <p className="text-[18px] font-black text-slate-900 mt-2">{formatPrice(unitPrice, lang)}</p>
            </div>
          </div>

          {view.options.length > 1 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2.5">{t("student_merch_variant")}</h3>
              <div className="flex flex-wrap gap-2">
                {view.options.map((option, index) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setSelectedOption(index)}
                    className={cn(
                      "flex items-center gap-2 rounded-full border pr-3 pl-1 py-1 text-xs font-bold transition active:scale-95",
                      selectedOption === index
                        ? "border-[#4f46e5] bg-[#ede9fe] text-[#4f46e5]"
                        : "border-slate-200 bg-white text-slate-600",
                    )}
                  >
                    <span className="h-8 w-8 overflow-hidden rounded-full bg-[#f3f1ff] border border-white">
                      <ProductImage
                        path={option.imagePath}
                        alt={option.name}
                        className="h-full w-full object-cover"
                      />
                    </span>
                    {option.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {sizes.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2.5">
                {t("student_merch_select_size")}
                <span className="ml-2 text-xs font-semibold text-slate-400">
                  · {t("student_merch_stock")} {stock}
                </span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {sizes.map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={cn(
                        "min-w-9 h-9 px-3 rounded-full text-xs font-bold border transition active:scale-95",
                        active
                          ? "bg-[#ede9fe] border-[#4f46e5] text-[#4f46e5]"
                          : "bg-white border-slate-200 text-slate-600 hover:border-slate-300",
                      )}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-full p-1">
              <button
                type="button"
                onClick={() => setQty((value) => Math.max(1, value - 1))}
                className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center active:scale-95"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center text-sm font-bold">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((value) => Math.min(Math.max(1, stock), value + 1))}
                className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center active:scale-95"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <span className="text-sm font-black text-slate-900 ml-auto">
              {formatPrice(unitPrice * qty, lang)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={!canAdd || addCartItem.isPending}
            className="w-full h-12 rounded-full bg-[#4f46e5] hover:bg-[#4338ca] text-white text-sm font-bold shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition disabled:opacity-50"
          >
            {t("student_merch_confirm_add")}
          </button>
        </div>
      )}
    </BottomSheet>
  );
}
