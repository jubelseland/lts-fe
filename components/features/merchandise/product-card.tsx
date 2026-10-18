"use client";

import React from "react";
import { Heart, ShoppingCart } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MerchProduct } from "@/lib/data/merchandise";
import { useTranslation } from "@/store/i18n-store";
import { ProductImage } from "@/components/features/merchandise/product-image";

function ProductFacts({
  product,
  lang,
  className,
}: {
  product: MerchProduct;
  lang: string;
  className?: string;
}) {
  const parts: string[] = [];
  if (product.variantCount) {
    parts.push(lang === "id" ? `${product.variantCount} varian` : `${product.variantCount} variants`);
  }
  if (typeof product.stockQuantity === "number") {
    parts.push(`${lang === "id" ? "Stok" : "Stock"} ${product.stockQuantity}`);
  }
  if (parts.length === 0) return null;
  return <p className={className}>{parts.join(" · ")}</p>;
}

export function ProductCard({
  product,
  onAdd,
  onToggleFav,
  isFav,
  onClick,
  variant = "default",
}: {
  product: MerchProduct;
  onAdd: () => void;
  onToggleFav: () => void;
  isFav: boolean;
  onClick: () => void;
  variant?: "default" | "featured" | "compact";
}) {
  const { lang } = useTranslation();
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
  const price = fmt(product.price);

  if (variant === "featured") {
    return (
      <div
        onClick={onClick}
        className="bg-white rounded-[24px] border border-slate-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer overflow-hidden group flex flex-col"
      >
        <div className="relative aspect-[1.6] bg-[#f8f7ff] overflow-hidden shrink-0">
          <ProductImage
            path={product.imagePath}
            alt={product.name}
            labeled
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
          />
          <span className="absolute top-3 left-3 bg-slate-900 text-white text-[11px] font-bold px-3 py-1 rounded-full tracking-wide">
            {(product.badge ?? "EXCLUSIVE").toUpperCase()}
          </span>
          {!product.inStock && (
            <span className="absolute top-3 right-3 bg-red-500 text-white text-[11px] font-bold px-3 py-1 rounded-full">
              HABIS
            </span>
          )}
        </div>
        <div className="p-4">
          <h3 className="text-[16px] font-black text-slate-900 leading-tight line-clamp-1">
            {product.shortName}
          </h3>
          <p className="text-[13px] text-slate-500 leading-tight line-clamp-1">
            {product.name}
          </p>
          <ProductFacts
            product={product}
            lang={lang}
            className="mt-1.5 text-[13px] font-semibold text-slate-500"
          />
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-[18px] font-black text-slate-900 shrink-0">
              {price}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAdd();
                }}
                disabled={!product.inStock}
                className="flex items-center gap-2 bg-[#4f46e5] hover:bg-[#4338ca] disabled:opacity-50 text-white rounded-full px-5 py-2.5 text-[13px] font-bold shadow-sm active:scale-[0.97] transition whitespace-nowrap"
              >
                <ShoppingCart className="w-4 h-4" />
                Add to Cart
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFav();
                }}
                className={cn(
                  "w-10 h-10 rounded-full bg-white border shadow-sm flex items-center justify-center active:scale-95 transition shrink-0",
                  isFav
                    ? "text-red-500 border-red-200 bg-red-50"
                    : "text-slate-400 border-slate-200",
                )}
              >
                <Heart
                  className={cn(
                    "w-[18px] h-[18px]",
                    isFav && "fill-red-500 text-red-500",
                  )}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div
        onClick={onClick}
        className="relative overflow-hidden rounded-[22px] bg-white border border-slate-100 shadow-sm hover:shadow-md transition-shadow cursor-pointer group flex flex-col"
      >
        <div className="relative aspect-square bg-[#f3f1ff] overflow-hidden shrink-0">
          <ProductImage
            path={product.imagePath}
            alt={product.name}
            labeled
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
          />
          <span className="absolute top-2.5 left-2.5 bg-slate-900 text-white text-[9px] font-bold px-2.5 py-1 rounded-full tracking-wide">
            {(product.badge ?? product.category).toUpperCase()}
          </span>
          {!product.inStock && (
            <span className="absolute top-2.5 right-2.5 bg-red-500 text-white text-[9px] font-bold px-2 py-1 rounded-full">
              HABIS
            </span>
          )}
        </div>
        <div className="px-3 pt-2.5 pb-3 flex flex-col flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-slate-900 leading-tight line-clamp-1">
            {product.shortName}
          </h3>
          <p className="text-[11px] text-slate-400 leading-tight line-clamp-1">
            {product.name}
          </p>
          <ProductFacts
            product={product}
            lang={lang}
            className="mt-1 text-[11px] font-semibold text-slate-500"
          />
          <span className="mt-2 text-[13px] font-bold text-slate-950 leading-none">
            {price}
          </span>
          <div className="mt-2.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAdd();
              }}
              disabled={!product.inStock}
              className="flex h-8 flex-1 items-center justify-center gap-1 rounded-full bg-[#4f46e5] hover:bg-[#4338ca] disabled:opacity-50 px-2.5 text-[11px] font-bold text-white active:scale-[0.98] transition whitespace-nowrap"
            >
              <ShoppingCart className="h-3.5 w-3.5 shrink-0" />
              {lang === "id" ? "Tambah" : "Add to Cart"}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFav();
              }}
              className={cn(
                "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border bg-white shadow-sm active:scale-95 transition",
                isFav
                  ? "text-red-500 border-red-200 bg-red-50"
                  : "text-slate-400 border-slate-200",
              )}
            >
              <Heart
                className={cn(
                  "h-3.5 w-3.5",
                  isFav && "fill-red-500 text-red-500",
                )}
              />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[28px] overflow-hidden border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
      <div
        onClick={onClick}
        className="relative aspect-square bg-[#f8f7ff] overflow-hidden cursor-pointer group"
      >
        <ProductImage
          path={product.imagePath}
          alt={product.name}
          labeled
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
        />
        <div className="absolute top-3 left-3 bg-slate-900/85 backdrop-blur text-white text-[10px] font-bold px-3 py-1.5 rounded-full">
          {product.badge ? product.badge.toUpperCase() : "EXCLUSIVE"}
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFav();
          }}
          className={cn(
            "absolute top-3 right-3 w-8 h-8 rounded-full bg-white shadow flex items-center justify-center border border-slate-100 active:scale-95 transition",
            isFav ? "text-red-500" : "text-slate-400",
          )}
        >
          <Heart className={cn("w-4 h-4", isFav && "fill-red-500")} />
        </button>
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h3
            onClick={onClick}
            className="font-bold text-[15px] text-slate-900 leading-tight line-clamp-2 cursor-pointer flex-1 min-w-0"
          >
            {product.name}
          </h3>
          {(product.variantCount ?? 0) > 0 && (
            <span className="shrink-0 text-[11px] font-bold text-[#4f46e5] bg-[#ede9fe] border border-[#ddd6fe] px-2 py-1 rounded-full">
              {product.variantCount} {lang === "en" ? "variants" : "varian"}
            </span>
          )}
        </div>
        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mt-1.5">
          {product.description}
        </p>
        <div className="flex items-center justify-between mt-4">
          <div className="min-w-0">
            <span className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
              Harga Spesial
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-[16px] font-black text-slate-900">
                {price}
              </span>
              {typeof product.stockQuantity === "number" && (
                <span className="text-[11px] font-semibold text-slate-500">
                  {lang === "id" ? "Stok" : "Stock"} {product.stockQuantity}
                </span>
              )}
              {product.originalPrice && (
                <span className="text-xs line-through text-slate-400">
                  {fmt(product.originalPrice)}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onAdd}
            disabled={!product.inStock}
            className="w-11 h-11 rounded-full bg-[#4f46e5] hover:bg-[#4338ca] disabled:opacity-40 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20 active:scale-95 transition shrink-0"
          >
            <ShoppingCart className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
