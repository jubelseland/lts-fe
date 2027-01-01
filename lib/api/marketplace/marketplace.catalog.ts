import { resolveAvatarUrl } from "@/lib/auth/config";
import { toPwaMediaUrl } from "@/lib/media/pwa-media";
import { htmlToText } from "@/lib/text/html-to-text";
import type { LanguageCode } from "@/lib/i18n/dictionaries";
import type {
  CreateMarketplaceOrderItem,
  LocalizedText,
  MarketplaceCart,
  MarketplaceCartItem,
  MarketplaceOrder,
  MarketplaceOrderItem,
  MarketplaceProduct,
  MarketplaceVariantSize,
} from "./marketplace.schemas";
import {
  formatMarketplaceSize,
  isAllSizeToken,
  marketplaceSizeLabel,
  toMarketplaceSizeScheme,
} from "./marketplace.sizes";

const DEFAULT_MARKETPLACE_MEDIA_BASE = "https://media.jubelse.com";

let learnedMediaBase = "";

export function rememberMarketplaceMediaUrl(path?: string | null) {
  const value = path?.trim();
  if (!value?.startsWith("http://") && !value?.startsWith("https://")) return;
  try {
    const url = new URL(value);
    if (url.pathname.includes("/marketplace-")) {
      learnedMediaBase = url.origin;
    }
  } catch {
    // ignore invalid URL
  }
}

export function rememberMarketplaceMediaFromProduct(product?: MarketplaceProduct | null) {
  if (!product) return;
  rememberMarketplaceMediaUrl(product.image_path);
  for (const variant of product.variants ?? []) {
    rememberMarketplaceMediaUrl(variant.image_path);
  }
}

export function getMarketplaceMediaBaseUrl() {
  return (
    process.env.NEXT_PUBLIC_MARKETPLACE_MEDIA_BASE_URL?.replace(/\/+$/, "") ||
    learnedMediaBase ||
    DEFAULT_MARKETPLACE_MEDIA_BASE
  );
}

export function resolveMarketplaceMediaUrl(path?: string | null) {
  const trimmed = path?.trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:") ||
    trimmed.startsWith("/api/pwa-media")
  ) {
    return toPwaMediaUrl(trimmed);
  }
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://")
  ) {
    rememberMarketplaceMediaUrl(trimmed);
    return toPwaMediaUrl(trimmed);
  }
  const relative = trimmed.replace(/^\/+/, "").replace(/^storage\//, "");
  return toPwaMediaUrl(`${getMarketplaceMediaBaseUrl()}/${relative}`);
}

export function pickLocalized(value?: LocalizedText | null, lang: LanguageCode = "id") {
  if (!value) return "";
  if (typeof value === "string") return value.trim();
  const localized = lang === "en" ? value.en : value.id;
  return (localized || value.id || value.en || "").trim();
}

function foldSearchText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function editDistance(left: string, right: string) {
  if (left === right) return 0;
  if (!left.length) return right.length;
  if (!right.length) return left.length;
  if (Math.abs(left.length - right.length) > 2) return 99;
  const row = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    let previous = i - 1;
    row[0] = i;
    for (let j = 1; j <= right.length; j += 1) {
      const current = row[j];
      const cost = left[i - 1] === right[j - 1] ? 0 : 1;
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + cost);
      previous = current;
    }
  }
  return row[right.length];
}

function tokenMatchesHaystack(haystack: string, token: string) {
  if (!token) return true;
  if (haystack.includes(token)) return true;
  const words = haystack.split(" ").filter(Boolean);
  const maxDistance = token.length >= 5 ? 2 : token.length >= 4 ? 1 : 0;
  return words.some((word) => {
    if (word.includes(token)) return true;
    if (token.length >= 3 && word.length >= 3 && (word.startsWith(token) || token.startsWith(word))) {
      return true;
    }
    if (maxDistance && editDistance(word, token) <= maxDistance) return true;
    if (maxDistance && word.length > token.length) {
      return editDistance(word.slice(0, token.length), token) <= maxDistance;
    }
    return false;
  });
}

export function productMatchesSearch(
  product: MarketplaceProduct,
  query: string,
  lang: LanguageCode = "id",
) {
  const tokens = foldSearchText(query).split(" ").filter(Boolean);
  if (!tokens.length) return true;
  const otherLang = lang === "en" ? "id" : "en";
  const haystack = foldSearchText(
    [
      pickLocalized(product.name, lang),
      pickLocalized(product.name, otherLang),
      htmlToText(pickLocalized(product.description, lang)),
      pickLocalized(product.category?.name, lang),
      pickLocalized(product.category?.name, otherLang),
      product.category?.code,
      ...(product.variants ?? []).map((variant) => variant.name ?? ""),
    ].join(" "),
  );
  return tokens.every((token) => tokenMatchesHaystack(haystack, token));
}

export function resolveProductImage(path?: string | null) {
  const publicUrl = resolveMarketplaceMediaUrl(path);
  if (publicUrl) return publicUrl;
  if (!path?.trim()) return "";
  const resolved = resolveAvatarUrl(path);
  return resolved === "/agim.png" ? "" : resolved;
}

export function getProductStock(product: MarketplaceProduct) {
  return product.stock_quantity || 0;
}

export function getProductTotalStock(product: MarketplaceProduct) {
  const total = product.total_stock_quantity;
  if (typeof total === "number" && Number.isFinite(total)) return Math.max(0, total);
  return getProductStock(product);
}

export const STATIC_QRIS_SRC = "/images/merchandise/qris-static.svg";

export type MarketplaceOrderPhase = "waiting" | "paid" | "cancelled";

export function formatMerchPrice(amount: number, lang: LanguageCode = "id") {
  if (lang === "en") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(Math.round(amount / 16000));
  }

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getOrderItems(order?: MarketplaceOrder | null) {
  if (!order) return [];
  if (order.items && order.items.length > 0) return order.items;
  return order.order_items ?? [];
}

export function getOrderTotal(order?: MarketplaceOrder | null) {
  if (!order) return 0;
  if (typeof order.grand_total === "number" && order.grand_total > 0) return order.grand_total;
  if (typeof order.total_amount === "number" && order.total_amount > 0) return order.total_amount;
  if (typeof order.total === "number" && order.total > 0) return order.total;
  return getOrderItems(order).reduce((sum, item) => sum + getOrderItemSubtotal(item), 0);
}

export function getOrderItemName(item: MarketplaceOrderItem, lang: LanguageCode = "id") {
  return (
    pickLocalized(item.product_name_snapshot, lang) ||
    item.variant_name_snapshot?.trim() ||
    item.product_name?.trim() ||
    item.name?.trim() ||
    pickLocalized(item.product?.name, lang) ||
    item.variant?.name?.trim() ||
    "Merchandise"
  );
}

export function getOrderItemSizeLabel(item: MarketplaceOrderItem) {
  const scheme = toMarketplaceSizeScheme(item.product?.category?.size_scheme);
  const snapshot = item.size_snapshot?.trim();
  const sizes = [item.variant_size, item.product_size];
  if (!snapshot) {
    return sizes.map((size) => marketplaceSizeLabel(size, scheme)).find(Boolean) || "";
  }
  const current = sizes.find((size) => size?.size?.trim() === snapshot);
  return marketplaceSizeLabel(current ?? { size: snapshot }, scheme);
}

export function getOrderItemDetailLine(item: MarketplaceOrderItem) {
  return [item.variant_name_snapshot?.trim(), getOrderItemSizeLabel(item), `x${item.quantity || 1}`]
    .filter(Boolean)
    .join(" · ");
}

type NestedOrderItemImage = MarketplaceOrderItem & {
  variant_size?: {
    image_path?: string | null;
    variant?: {
      image_path?: string | null;
      product?: { image_path?: string | null };
    };
  };
};

export function getOrderItemImageCandidates(item: MarketplaceOrderItem) {
  const nested = item as NestedOrderItemImage;
  const raw = [
    item.variant?.image_path,
    nested.variant_size?.variant?.image_path,
    item.product?.image_path,
    nested.variant_size?.variant?.product?.image_path,
    item.image_path,
    item.image_url,
    item.image,
  ];
  return [...new Set(raw.map((value) => resolveMarketplaceMediaUrl(value)).filter(Boolean))];
}

export function getOrderItemImagePath(item: MarketplaceOrderItem) {
  return getOrderItemImageCandidates(item)[0] ?? null;
}

export function getOrderItemSubtotal(item: MarketplaceOrderItem) {
  if (typeof item.subtotal === "number" && item.subtotal > 0) return item.subtotal;
  const unit = item.unit_price_snapshot ?? item.unit_price ?? item.price ?? 0;
  return unit * (item.quantity || 1);
}

export function getOrderQrisSrc(order?: MarketplaceOrder | null) {
  return order?.qris_image_url?.trim() || STATIC_QRIS_SRC;
}

export function normalizeOrderStatus(status?: string | null): MarketplaceOrderPhase {
  const value = (status || "").toLowerCase().replace(/[\s-]+/g, "_");
  if (
    value.includes("cancel") ||
    value.includes("void") ||
    value.includes("reject") ||
    value.includes("expired")
  ) {
    return "cancelled";
  }
  if (
    value.includes("success") ||
    value.includes("paid") ||
    value.includes("complete") ||
    value.includes("confirm") ||
    value.includes("settled")
  ) {
    return "paid";
  }
  return "waiting";
}

export function isWaitingOrder(order?: MarketplaceOrder | null) {
  return normalizeOrderStatus(order?.status) === "waiting";
}

export function countWaitingOrders(orders: MarketplaceOrder[] = []) {
  return orders.filter((order) => isWaitingOrder(order)).length;
}

export function getCartItems(cart?: MarketplaceCart | null) {
  return cart?.items ?? [];
}

export function getCartItemProductId(item: MarketplaceCartItem) {
  return item.marketplace_product_id || item.product_id || item.product?.id || "";
}

export function getCartItemVariantId(item: MarketplaceCartItem) {
  return item.marketplace_product_variant_id || item.variant_id || item.variant?.id || "";
}

export function getCartItemSizeId(item: MarketplaceCartItem) {
  return item.marketplace_product_variant_size_id || item.variant_size_id || item.variant_size?.id || "";
}

export function pickProductSize(sizes: MarketplaceVariantSize[] | undefined) {
  const active = (sizes ?? []).filter((size) => size.is_active !== false && size.id);
  if (active.length === 0) return undefined;
  if (active.length === 1) return active[0];
  return active.find((size) => isAllSizeToken(size.size)) ?? active[0];
}

function sizeValue(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object" && "size" in value) {
    const size = (value as { size?: unknown }).size;
    return typeof size === "string" ? size.trim() : "";
  }
  return "";
}

function sizeIdValue(value: unknown): string {
  if (value && typeof value === "object" && "id" in value && (value as { id?: unknown }).id != null) {
    return String((value as { id: unknown }).id);
  }
  return "";
}

export function getCartItemProductSizeId(item: MarketplaceCartItem) {
  const nested = item.product_size;
  const direct =
    item.marketplace_product_size_id ||
    item.product_size_id ||
    item.size_id ||
    nested?.id ||
    sizeIdValue(item.size) ||
    "";
  if (direct) return String(direct);
  return pickProductSize(item.product?.sizes)?.id || "";
}

export function getCartItemProductSizeToken(item: MarketplaceCartItem) {
  const nested = item.product_size?.size?.trim() || sizeValue(item.size);
  if (nested) return nested;
  return pickProductSize(item.product?.sizes)?.size || "";
}

export function toCartCheckoutItem(item: MarketplaceCartItem): CreateMarketplaceOrderItem {
  const variantId = getCartItemVariantId(item);
  const variantSizeId = getCartItemSizeId(item);
  const productSizeId = getCartItemProductSizeId(item);
  const productSizeToken = getCartItemProductSizeToken(item);
  return {
    product_id: getCartItemProductId(item),
    quantity: item.quantity || 1,
    ...(variantId ? { variant_id: variantId } : {}),
    ...(variantSizeId ? { variant_size_id: variantSizeId } : {}),
    ...(!variantId && productSizeId
      ? { size_id: productSizeId, ...(productSizeToken ? { size: productSizeToken } : {}) }
      : {}),
  };
}

export function getCartItemName(item: MarketplaceCartItem, lang: LanguageCode = "id") {
  return (
    pickLocalized(item.product?.name, lang) ||
    item.variant?.name?.trim() ||
    "Merchandise"
  );
}

export function getCartItemImagePath(item: MarketplaceCartItem) {
  return (
    resolveMarketplaceMediaUrl(item.variant?.image_path) ||
    resolveMarketplaceMediaUrl(item.product?.image_path) ||
    null
  );
}

export function getCartItemPrice(item: MarketplaceCartItem) {
  return (
    item.variant_size?.price ||
    item.product_size?.price ||
    item.unit_price ||
    item.price ||
    item.product?.price ||
    0
  );
}

export function getCartItemSizeLabel(item: MarketplaceCartItem) {
  const scheme = toMarketplaceSizeScheme(item.product?.category?.size_scheme);
  return (
    marketplaceSizeLabel(item.variant_size, scheme) ||
    marketplaceSizeLabel(item.product_size, scheme) ||
    formatMarketplaceSize(sizeValue(item.size), scheme) ||
    marketplaceSizeLabel(pickProductSize(item.product?.sizes), scheme)
  );
}

export function getCartTotal(cart?: MarketplaceCart | null) {
  return getCartItems(cart).reduce((sum, item) => sum + getCartItemPrice(item) * (item.quantity || 1), 0);
}

export function getCartQuantity(cart?: MarketplaceCart | null) {
  return getCartItems(cart).reduce((sum, item) => sum + (item.quantity || 0), 0);
}

export function getQrisPhotoUrl(data?: { photo_qris?: string | null; qris_url?: string | null; image_url?: string | null; image_path?: string | null } | null) {
  return (
    data?.photo_qris?.trim() ||
    data?.qris_url?.trim() ||
    data?.image_url?.trim() ||
    data?.image_path?.trim() ||
    STATIC_QRIS_SRC
  );
}

function errorCode(error: unknown) {
  if (!error || typeof error !== "object") return "";
  const record = error as {
    message?: string;
    data?: {
      code?: string;
      error?: string;
      message?: string;
      data?: { code?: string; error?: string; message?: string };
    };
  };
  return String(
    record.data?.code ||
      record.data?.error ||
      record.data?.data?.code ||
      record.data?.data?.error ||
      record.data?.message ||
      record.message ||
      "",
  )
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
}

export function marketplaceErrorMessage(error: unknown, fallback: string) {
  const code = errorCode(error);
  if (code.includes("ORDER_OUT_OF_STOCK") || code.includes("OUT_OF_STOCK")) {
    return "Stok tidak cukup.";
  }
  if (code.includes("PRODUCT_SIZE_REQUIRED")) {
    return "Ukuran produk wajib dipilih.";
  }
  if (code.includes("VARIANT_SIZE_REQUIRED")) {
    return "Ukuran varian wajib dipilih.";
  }
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}
