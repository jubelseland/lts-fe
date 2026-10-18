"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { ArrowLeft, Heart, ReceiptText, ShoppingCart, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { MobileDock } from "@/components/layouts/mobile-dock";
import { useTranslation } from "@/store/i18n-store";
import { useDebounce } from "@/lib/hooks/use-debounce";
import { getSwipeX, useSwipeTabs } from "@/lib/hooks/use-swipe-tabs";
import { useSectionBack } from "@/lib/nav/use-section-back";
import type { MerchProduct } from "@/lib/data/merchandise";
import type { MarketplaceProduct } from "@/lib/api/marketplace/marketplace.schemas";
import { CategoryPills } from "@/components/features/merchandise/category-pills";
import { SearchBar } from "@/components/features/merchandise/search-bar";
import { FilterSheet } from "@/components/features/filters/filter-sheet";
import {
  isFullPriceRange,
  PriceRangeFilter,
  type PriceRangeValue,
} from "@/components/features/filters/price-range-filter";
import { ScrambleText } from "@/components/ui/scramble-text";
import {
  useMarketplaceCart,
  useMarketplaceCategories,
  useMarketplaceFavorites,
  useMarketplaceOrders,
  useMarketplaceProducts,
  useToggleMarketplaceFavorite,
} from "@/lib/api/marketplace/use-marketplace";
import { countWaitingOrders, getCartQuantity, productMatchesSearch } from "@/lib/api/marketplace/marketplace.catalog";
import { ProductGrid, ProductGridSkeleton } from "./_components/product-grid";
import { AddToCartSheet } from "./_components/add-to-cart-sheet";
import { formatPrice } from "./_utils/format-price";
import {
  catalogPriceBounds,
  productMatchesPriceRange,
  toCardProduct,
  toCategoryPills,
} from "./_utils/product-view";

export default function MerchandisePage() {
  const router = useRouter();
  const { goBack } = useSectionBack();
  const { t, lang } = useTranslation();
  const [q, setQ] = useState("");
  const debouncedQ = useDebounce(q, 300);
  const [cat, setCat] = useState("all");
  const [cartProduct, setCartProduct] = useState<MarketplaceProduct | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [priceRange, setPriceRange] = useState<PriceRangeValue | null>(null);
  const [draftRange, setDraftRange] = useState<PriceRangeValue | null>(null);

  const { data: categories = [] } = useMarketplaceCategories();
  const { data: products = [], isLoading } = useMarketplaceProducts();
  const { data: orders = [] } = useMarketplaceOrders();
  const { data: favorites = [] } = useMarketplaceFavorites();
  const { data: cart } = useMarketplaceCart();
  const toggleFavorite = useToggleMarketplaceFavorite();
  const waitingOrderCount = countWaitingOrders(orders);
  const favoriteIds = useMemo(() => new Set(favorites.map((item) => item.id)), [favorites]);
  const wishlistCount = favoriteIds.size;
  const totalItems = getCartQuantity(cart);

  const pills = useMemo(
    () => toCategoryPills(categories, lang, lang === "en" ? "All" : "Semua"),
    [categories, lang],
  );
  const categoryValues = useMemo(() => pills.map((pill) => pill.id), [pills]);
  const activeCategory = categoryValues.includes(cat) ? cat : "all";
  const panelCount = Math.max(categoryValues.length, 1);
  const panelWidth = 100 / panelCount;
  const panelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [panelHeights, setPanelHeights] = useState<Record<string, number>>({});
  const reduceMotion = useReducedMotion();
  const {
    swipeOffsetX,
    isSwiping,
    containerWidth,
    ...swipeCategoryHandlers
  } = useSwipeTabs({
    value: activeCategory,
    values: categoryValues,
    onValueChange: setCat,
  });
  const bounds = useMemo(() => catalogPriceBounds(products), [products]);
  const activeRange = priceRange && !isFullPriceRange(priceRange, bounds) ? priceRange : null;
  const cardsByCategory = useMemo(
    () => Object.fromEntries(
      categoryValues.map((categoryId) => {
        const categoryProducts = categoryId === "all"
          ? products
          : products.filter((product) => (
            product.marketplace_category_id || product.category?.id
          ) === categoryId);
        const searchedProducts = categoryProducts.filter((product) =>
          productMatchesSearch(product, debouncedQ, lang),
        );
        const filteredProducts = activeRange
          ? searchedProducts.filter((product) => productMatchesPriceRange(product, activeRange))
          : searchedProducts;
        return [categoryId, filteredProducts.map((product) => toCardProduct(product, lang))];
      }),
    ) as Record<string, MerchProduct[]>,
    [activeRange, categoryValues, debouncedQ, lang, products],
  );
  const cards = cardsByCategory[activeCategory] ?? [];
  const draft = draftRange ?? bounds;
  const pricePresets = useMemo(() => {
    if (bounds.max <= bounds.min) {
      return [{ id: "all", label: t("student_merch_filter_all"), value: bounds }];
    }
    const mid = bounds.min + Math.round((bounds.max - bounds.min) / 2);
    return [
      { id: "all", label: t("student_merch_filter_all"), value: bounds },
      { id: "low", label: `≤ ${formatPrice(mid, lang)}`, value: { min: bounds.min, max: mid } },
      { id: "high", label: `≥ ${formatPrice(mid, lang)}`, value: { min: mid, max: bounds.max } },
    ];
  }, [bounds, lang, t]);

  const toggleFav = (id: string) => {
    const wasFav = favoriteIds.has(id) || Boolean(products.find((item) => item.id === id)?.is_favorite);
    toggleFavorite.mutate(
      { productId: id, favorite: wasFav },
      {
        onSuccess: () => {
          toast.success(wasFav ? "Dihapus dari favorit" : "Ditambah ke favorit", {
            description: cards.find((p) => p.id === id)?.shortName,
            duration: 1500,
          });
        },
        onError: (error) => {
          toast.error(error instanceof Error ? error.message : "Gagal mengubah favorit");
        },
      },
    );
  };

  const handleAdd = (p: MerchProduct) => {
    if (!p.inStock) {
      toast.error("Stok habis", {
        description: `${p.name} sedang tidak tersedia.`,
      });
      return;
    }
    const raw = products.find((item) => item.id === p.id) ?? null;
    if (!raw) return;
    setCartProduct(raw);
  };

  const resetFilters = () => {
    setQ("");
    setCat("all");
    setPriceRange(null);
    setDraftRange(bounds);
  };

  useEffect(() => {
    const panels = categoryValues
      .map((categoryId) => ({ categoryId, element: panelRefs.current[categoryId] }))
      .filter(
        (panel): panel is { categoryId: string; element: HTMLDivElement } => panel.element !== null,
      );

    if (panels.length === 0) return;

    const updatePanelHeights = () => {
      setPanelHeights((current) => {
        let changed = false;
        const next = { ...current };

        for (const panel of panels) {
          const nextHeight = panel.element.offsetHeight;
          if (next[panel.categoryId] !== nextHeight) {
            next[panel.categoryId] = nextHeight;
            changed = true;
          }
        }

        return changed ? next : current;
      });
    };

    updatePanelHeights();
    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(updatePanelHeights);
    panels.forEach((panel) => observer.observe(panel.element));
    return () => observer.disconnect();
  }, [categoryValues]);

  const renderCategoryPanel = (categoryId: string) => {
    const categoryCards = cardsByCategory[categoryId] ?? [];

    if (isLoading) {
      return <ProductGridSkeleton />;
    }

    if (categoryCards.length === 0) {
      return (
        <div className="mx-1 rounded-[24px] border border-slate-100 bg-white p-8 text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-slate-100">
            <Sparkles className="h-7 w-7 text-slate-400" />
          </div>
          <p className="text-sm font-semibold text-slate-700">
            {activeRange ? t("student_merch_no_price_match") : t("student_merch_no_product")}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {t("student_merch_no_product_desc")}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            {t("student_merch_reset_filter")}
          </button>
        </div>
      );
    }

    return (
      <>
        <ProductGrid
          products={categoryCards}
          isFav={(id) => favoriteIds.has(id) || Boolean(products.find((item) => item.id === id)?.is_favorite)}
          onToggleFav={toggleFav}
          onAdd={handleAdd}
          onOpen={(id) => router.push(`/siswa/merchandise/${id}`)}
        />
        <div className="mx-1 mt-2 flex items-center justify-between rounded-[24px] border border-slate-100 bg-white p-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#4f46e5]">
              {t("student_merch_exclusive_collection")}
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {t("student_merch_world_cup")}
            </p>
            <p className="text-xs text-slate-500">
              {t("student_merch_world_cup_desc")}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400">
              {t("student_merch_start_from")}
            </p>
            <p className="text-sm font-black text-slate-900">
              {formatPrice(categoryCards[0]?.price ?? 0, lang)}
            </p>
          </div>
        </div>
      </>
    );
  };

  const activeCategoryIndex = Math.max(categoryValues.indexOf(activeCategory), 0);
  const adjacentCategory = isSwiping
    ? swipeOffsetX < 0
      ? categoryValues[activeCategoryIndex + 1]
      : categoryValues[activeCategoryIndex - 1]
    : undefined;
  const activePanelHeight = panelHeights[activeCategory] ?? 0;
  const swipePanelHeight = isSwiping && adjacentCategory
    ? Math.max(activePanelHeight, panelHeights[adjacentCategory] ?? 0)
    : activePanelHeight;

  return (
    <div className="flex flex-col w-full min-h-screen bg-[#f8f7ff] text-slate-800 pb-8">
      <div className="bg-white/80 backdrop-blur-xl px-4 py-3.5 sticky top-0 z-30 border-b border-slate-100/80 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={goBack}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 active:scale-[0.96] transition-colors"
          >
            <ArrowLeft className="w-[18px] h-[18px] stroke-[2.2]" />
          </button>
          <h1 className="text-[17px] font-black tracking-[-0.02em] text-slate-900 uppercase leading-none">
            AKADEMI <span className="text-[#4f46e5]">STORE</span>
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push("/siswa/merchandise/pesanan")}
            className="relative w-10 h-10 rounded-full bg-white border border-slate-200 text-slate-600 flex items-center justify-center shadow-sm active:scale-[0.96] transition hover:bg-slate-50"
            aria-label={
              waitingOrderCount > 0
                ? `${waitingOrderCount} ${t("student_merch_orders_waiting_badge")}`
                : t("student_merch_orders_title")
            }
            title={
              waitingOrderCount > 0
                ? `${waitingOrderCount} ${t("student_merch_orders_waiting_badge")}`
                : t("student_merch_orders_title")
            }
          >
            <ReceiptText className="w-[18px] h-[18px]" />
            {waitingOrderCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-[#4f46e5] text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white leading-none">
                {waitingOrderCount}
              </span>
            )}
          </button>
          <button
            onClick={() => router.push("/siswa/merchandise/favorit")}
            className="relative w-10 h-10 rounded-full bg-white border border-slate-200 text-slate-600 flex items-center justify-center shadow-sm active:scale-[0.96] transition hover:bg-slate-50"
          >
            <Heart className="w-[18px] h-[18px]" />
            {wishlistCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-[#4f46e5] text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white leading-none">
                {wishlistCount}
              </span>
            )}
          </button>
          <button
            onClick={() => router.push("/siswa/keranjang")}
            className="relative w-10 h-10 rounded-full bg-[#0f172a] text-white flex items-center justify-center shadow-[0_2px_10px_rgba(15,23,42,0.12)] active:scale-[0.96] transition"
          >
            <ShoppingCart className="w-[18px] h-[18px]" />
            {totalItems > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-[#4f46e5] text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white leading-none">
                {totalItems}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="px-4 pt-4 pb-3 space-y-3.5 max-w-lg mx-auto w-full">
        <div className="space-y-1 flex justify-between">
          <h2 className="text-[24px] font-black leading-none tracking-tight text-slate-900">
            <ScrambleText text={t("student_merch_header_title")} delay={0} duration={700} />
            <ScrambleText
              text={t("student_merch_header_subtitle")}
              delay={180}
              duration={800}
              className="block text-slate-400 font-bold text-[18px] mt-0.5"
              as="span"
            />
          </h2>
          <p className="text-[11px] mt-7 font-medium tracking-wide text-slate-900 uppercase">
            <ScrambleText text={t("student_merch_wear_passion")} delay={380} duration={900} />
          </p>
        </div>
        <SearchBar
          value={q}
          onChange={setQ}
          placeholder={t("student_merch_search_placeholder")}
          filterActive={Boolean(activeRange)}
          onFilterClick={() => {
            setDraftRange(priceRange ?? bounds);
            setFilterOpen(true);
          }}
        />
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[13px] font-bold tracking-tight text-slate-800">
              {t("student_merch_category")}
            </span>
            <button
              onClick={() => setCat("all")}
              className="text-[12px] font-medium text-slate-400 hover:text-slate-600"
            >
              {t("student_merch_see_all")}
            </button>
          </div>
          <CategoryPills value={cat} onChange={setCat} items={pills} />
        </div>
      </div>

      <div
        {...swipeCategoryHandlers}
        className="mx-auto w-full max-w-lg overflow-hidden touch-pan-y"
        style={swipePanelHeight > 0 ? { height: swipePanelHeight } : undefined}
      >
        <div
          className="flex items-start"
          style={{
            width: `${panelCount * 100}%`,
            transform: containerWidth > 0
              ? `translate3d(${getSwipeX(activeCategoryIndex, swipeOffsetX, containerWidth)}px, 0, 0)`
              : `translate3d(-${activeCategoryIndex * panelWidth}%, 0, 0)`,
            transition: reduceMotion || isSwiping
              ? "none"
              : "transform 260ms cubic-bezier(0.2, 0, 0, 1)",
            willChange: isSwiping ? "transform" : "auto",
          }}
        >
          {categoryValues.map((categoryId) => (
            <div
              key={categoryId}
              ref={(element) => {
                panelRefs.current[categoryId] = element;
              }}
              style={{ width: `${panelWidth}%` }}
              className="flex shrink-0 flex-col px-3"
              aria-hidden={activeCategory !== categoryId}
              inert={activeCategory !== categoryId}
            >
              {renderCategoryPanel(categoryId)}
            </div>
          ))}
        </div>
      </div>

      <MobileDock />

      <AddToCartSheet
        product={cartProduct}
        open={Boolean(cartProduct)}
        onClose={() => setCartProduct(null)}
      />

      <FilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        title={t("student_merch_filter_title")}
        resetLabel={t("student_merch_filter_reset")}
        applyLabel={t("student_merch_filter_apply")}
        onReset={() => {
          setDraftRange(bounds);
          setPriceRange(null);
          setFilterOpen(false);
        }}
        onApply={() => {
          setPriceRange(draft);
          setFilterOpen(false);
        }}
      >
        <PriceRangeFilter
          bounds={bounds}
          value={draft}
          onChange={setDraftRange}
          presets={pricePresets}
          lang={lang}
        />
      </FilterSheet>
    </div>
  );
}
