import type { MerchProduct } from "@/lib/data/merchandise";
import type { LanguageCode } from "@/lib/i18n/dictionaries";
import { containsHtml, htmlToText } from "@/lib/text/html-to-text";
import {
  getProductTotalStock,
  pickLocalized,
  resolveMarketplaceMediaUrl,
  resolveProductImage,
} from "@/lib/api/marketplace/marketplace.catalog";
import type {
  AddMarketplaceCartItemPayload,
  MarketplaceCategory,
  MarketplaceProduct,
  MarketplaceVariant,
  MarketplaceVariantSize,
} from "@/lib/api/marketplace/marketplace.schemas";
import {
  marketplaceSizeLabel,
  resolvePickedSize,
  sizePickerChoices,
  toMarketplaceSizeScheme,
  type MarketplaceSizeChoice,
  type MarketplaceSizeScheme,
} from "@/lib/api/marketplace/marketplace.sizes";

export type ProductOptionView = {
  id: string;
  kind: "default" | "variant";
  name: string;
  image: string;
  imagePath: string | null;
  price: number;
  stock: number;
  sizes: MarketplaceVariantSize[];
  sizeChoices: MarketplaceSizeChoice[];
};

export function optionSizeChoices(option: ProductOptionView | undefined) {
  return option?.sizeChoices ?? [];
}

export function resolveOptionSize(option: ProductOptionView | undefined, selected: string | null) {
  if (!option) return undefined;
  return resolvePickedSize(option.sizes, selected);
}

export function selectedOptionSizeLabel(
  option: ProductOptionView | undefined,
  selected: string | null,
  scheme: MarketplaceSizeScheme | null,
) {
  return marketplaceSizeLabel(resolveOptionSize(option, selected), scheme);
}

export function sizePickerHeadingKey(scheme: MarketplaceSizeScheme | null) {
  if (scheme === "shoe") return "student_merch_select_size_shoe";
  if (scheme === "ball") return "student_merch_select_size_ball";
  return "student_merch_select_size";
}

export type ProductView = {
  card: MerchProduct;
  categoryId: string;
  sizeScheme: MarketplaceSizeScheme | null;
  options: ProductOptionView[];
};

function toVariantOption(
  variant: MarketplaceVariant,
  fallback: { image: string; price: number; stock: number },
  scheme: MarketplaceSizeScheme | null,
): ProductOptionView {
  const name = variant.name?.trim() || "Variant";
  const sizes = variant.sizes.filter((size) => size.is_active !== false);
  const hasCustomSizes = sizes.length > 0;
  return {
    id: variant.id,
    kind: "variant",
    name,
    image: resolveProductImage(variant.image_path) || fallback.image,
    imagePath: resolveMarketplaceMediaUrl(variant.image_path) || null,
    price: hasCustomSizes ? (sizes[0]?.price ?? fallback.price) : fallback.price,
    stock: hasCustomSizes
      ? sizes.reduce((sum, size) => sum + (size.stock_quantity || 0), 0)
      : fallback.stock,
    sizes,
    sizeChoices: sizePickerChoices(sizes, scheme),
  };
}

function activeSizes(sizes: MarketplaceVariantSize[] | undefined) {
  return (sizes ?? []).filter((size) => size.is_active !== false);
}

function toDefaultOption(
  product: MarketplaceProduct,
  name: string,
  image: string,
  scheme: MarketplaceSizeScheme | null,
): ProductOptionView {
  const sizes = activeSizes(product.sizes);
  const hasSizes = sizes.length > 0;
  return {
    id: `default:${product.id}`,
    kind: "default",
    name,
    image,
    imagePath: resolveMarketplaceMediaUrl(product.image_path) || null,
    price: hasSizes ? (sizes[0]?.price ?? product.price) : product.price,
    stock: hasSizes
      ? sizes.reduce((sum, size) => sum + (size.stock_quantity || 0), 0)
      : (product.stock_quantity ?? 0),
    sizes,
    sizeChoices: sizePickerChoices(sizes, scheme),
  };
}

export function toProductView(
  product: MarketplaceProduct,
  lang: LanguageCode = "id",
): ProductView {
  const name = pickLocalized(product.name, lang) || "Merchandise";
  const category = pickLocalized(product.category?.name, lang) || "Store";
  const image = resolveProductImage(product.image_path);
  const sizeScheme = toMarketplaceSizeScheme(product.category?.size_scheme);
  const variants = product.variants
    .filter((variant) => variant.is_active !== false)
    .map((variant) =>
      toVariantOption(
        variant,
        {
          image,
          price: product.price,
          stock: product.stock_quantity ?? 0,
        },
        sizeScheme,
      ),
    );
  const original = toDefaultOption(product, name, image, sizeScheme);
  const options: ProductOptionView[] = variants.length ? [original, ...variants] : [original];
  const sizes = [...new Set(variants.flatMap((option) => option.sizes.map((size) => size.size)))];
  const stockQuantity = getProductTotalStock(product);

  return {
    categoryId: product.marketplace_category_id || product.category?.id || "",
    sizeScheme,
    options,
    card: {
      id: product.id,
      name,
      shortName: name,
      price: product.price,
      image,
      imagePath: resolveMarketplaceMediaUrl(product.image_path) || null,
      category,
      rating: 0,
      reviews: 0,
      sizes,
      colors: [],
      // Deskripsi dari editor admin berupa HTML; kartu dan ringkasan butuh teks polos.
      description: toPlainDescription(pickLocalized(product.description, lang)),
      badge: category,
      inStock: stockQuantity > 0,
      stockQuantity,
      hasVariants: variants.length > 0,
      variantCount: variants.length,
    },
  };
}

function toPlainDescription(value: string) {
  return containsHtml(value) ? htmlToText(value) : value;
}

export function toCardProduct(product: MarketplaceProduct, lang: LanguageCode = "id") {
  return toProductView(product, lang).card;
}

export function toCategoryPills(
  categories: MarketplaceCategory[],
  lang: LanguageCode,
  allLabel: string,
) {
  return [
    { id: "all", label: allLabel },
    ...categories.map((category) => ({
      id: category.id,
      label: pickLocalized(category.name, lang) || "Kategori",
      icon: category.icon ?? undefined,
    })),
  ];
}

export function defaultCartOptionIndex(_options: ProductOptionView[]) {
  return 0;
}

export function buildAddCartPayload(
  productId: string,
  option: ProductOptionView,
  selectedSize: string | null,
  quantity: number,
): { ok: true; payload: AddMarketplaceCartItemPayload } | { ok: false } {
  const needsSize = option.sizes.length > 0;
  const size = needsSize ? resolveOptionSize(option, selectedSize) : undefined;
  if (needsSize && !size) return { ok: false };

  if (option.kind === "variant") {
    return {
      ok: true,
      payload: {
        product_id: productId,
        variant_id: option.id,
        quantity,
        ...(size ? { variant_size_id: size.id } : {}),
      },
    };
  }

  return {
    ok: true,
    payload: {
      product_id: productId,
      quantity,
      ...(size ? { size_id: size.id, size: size.size } : {}),
    },
  };
}

export function selectedOptionPrice(option: ProductOptionView | undefined, size: string | null) {
  if (!option) return 0;
  const match = resolveOptionSize(option, size);
  if (match) return match.price;
  if (option.sizes.length === 0) return option.price;
  return option.sizes[0]?.price ?? option.price;
}

export function selectedOptionStock(option: ProductOptionView | undefined, size: string | null) {
  if (!option) return 0;
  const match = resolveOptionSize(option, size);
  if (match) return match.stock_quantity ?? option.stock;
  if (option.sizes.length === 0) return option.stock;
  return option.stock;
}

export type PriceSpan = { min: number; max: number };

export function productPriceSpan(product: MarketplaceProduct): PriceSpan {
  const prices = [product.price];
  for (const size of product.sizes ?? []) {
    if (size.is_active === false) continue;
    prices.push(size.price);
  }
  for (const variant of product.variants) {
    if (variant.is_active === false) continue;
    for (const size of variant.sizes) {
      if (size.is_active === false) continue;
      prices.push(size.price);
    }
  }
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

export function catalogPriceBounds(products: MarketplaceProduct[]): PriceSpan {
  if (products.length === 0) return { min: 0, max: 0 };
  const spans = products.map(productPriceSpan);
  return {
    min: Math.min(...spans.map((span) => span.min)),
    max: Math.max(...spans.map((span) => span.max)),
  };
}

export function productMatchesPriceRange(product: MarketplaceProduct, range: PriceSpan) {
  const span = productPriceSpan(product);
  return span.max >= range.min && span.min <= range.max;
}
