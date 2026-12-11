import { fetchApi } from "@/lib/api/core/api";
import { guardedFetch } from "@/lib/subscription/guard";
import { getApiBaseUrl } from "@/lib/auth/config";
import { tokenStore } from "@/lib/auth/token";
import {
  rememberMarketplaceMediaFromProduct,
  rememberMarketplaceMediaUrl,
  resolveMarketplaceMediaUrl,
  pickProductSize,
} from "./marketplace.catalog";
import {
  cancelMockMarketplaceOrder,
  createMockMarketplaceOrder,
  getMockMarketplaceCategories,
  getMockMarketplaceOrder,
  getMockMarketplaceProduct,
  getMockMarketplaceProducts,
} from "./marketplace.mock";
import {
  marketplaceCategoryListResponseSchema,
  marketplaceCartResponseSchema,
  marketplaceCartItemSchema,
  marketplaceFavoriteListResponseSchema,
  marketplaceOrderItemSchema,
  marketplaceOrderSchema,
  marketplaceOrderListResponseSchema,
  marketplaceOrderResponseSchema,
  marketplaceProductDetailResponseSchema,
  marketplaceProductListResponseSchema,
  marketplaceProductSchema,
  marketplaceQrisResponseSchema,
  type AddMarketplaceCartItemPayload,
  type CreateMarketplaceOrderPayload,
  type MarketplaceCategoryListResponse,
  type MarketplaceFavoriteListResponse,
  type MarketplaceOrderListResponse,
  type MarketplaceOrderResponse,
  type MarketplaceProduct,
  type MarketplaceProductDetailResponse,
  type MarketplaceProductListParams,
  type MarketplaceProductListResponse,
} from "./marketplace.schemas";

/**
 * Live contract (Bruno 90-Shared PWA / 03-Marketplace):
 *   GET  /api/v1/pwa/marketplace/categories
 *   GET  /api/v1/pwa/marketplace/products
 *   GET  /api/v1/pwa/marketplace/products/:id
 *   POST /api/v1/pwa/marketplace/orders
 *   GET  /api/v1/pwa/marketplace/orders
 *   GET  /api/v1/pwa/marketplace/orders/:id
 *   POST /api/v1/pwa/marketplace/orders/:id/cancel
 *   GET    /pwa/marketplace/favorites
 *   POST   /pwa/marketplace/products/:id/favorite
 *   DELETE /pwa/marketplace/products/:id/favorite
 *   GET    /pwa/marketplace/cart
 *   POST   /pwa/marketplace/cart/items
 *   PATCH  /pwa/marketplace/cart/items/:id
 *   DELETE /pwa/marketplace/cart/items/:id
 *   DELETE /pwa/marketplace/cart
 *   GET    /pwa/marketplace/qris
 */
const MARKETPLACE_CATALOG_API_ENABLED = true;
const MARKETPLACE_ORDER_API_ENABLED = true;

const CATEGORY_PATHS = [
  "/api/v1/pwa/marketplace/categories",
  "/pwa/marketplace/categories",
];

const PRODUCT_LIST_PATHS = [
  "/api/v1/pwa/marketplace/products",
  "/pwa/marketplace/products",
];

const PRODUCT_DETAIL_PATHS = (productId: string) => [
  `/api/v1/pwa/marketplace/products/${productId}`,
  `/pwa/marketplace/products/${productId}`,
];

const ORDER_CREATE_PATHS = [
  "/api/v1/pwa/marketplace/orders",
  "/pwa/marketplace/orders",
];

const ORDER_DETAIL_PATHS = (orderId: string) => [
  `/api/v1/pwa/marketplace/orders/${orderId}`,
  `/pwa/marketplace/orders/${orderId}`,
];

const ORDER_CANCEL_PATHS = (orderId: string) => [
  `/api/v1/pwa/marketplace/orders/${orderId}/cancel`,
  `/pwa/marketplace/orders/${orderId}/cancel`,
];

const FAVORITE_LIST_PATHS = [
  "/api/v1/pwa/marketplace/favorites",
  "/pwa/marketplace/favorites",
];

const FAVORITE_TOGGLE_PATHS = (productId: string) => [
  `/api/v1/pwa/marketplace/products/${productId}/favorite`,
  `/pwa/marketplace/products/${productId}/favorite`,
];

const CART_PATHS = ["/api/v1/pwa/marketplace/cart", "/pwa/marketplace/cart"];

const CART_ITEM_PATHS = [
  "/api/v1/pwa/marketplace/cart/items",
  "/pwa/marketplace/cart/items",
];

const CART_ITEM_DETAIL_PATHS = (cartItemId: string) => [
  `/api/v1/pwa/marketplace/cart/items/${cartItemId}`,
  `/pwa/marketplace/cart/items/${cartItemId}`,
];

const QRIS_PATHS = ["/api/v1/pwa/marketplace/qris", "/pwa/marketplace/qris"];

function asOrder(
  data: MarketplaceOrderResponse["data"],
  message = "Berhasil",
): MarketplaceOrderResponse {
  return { success: true, message, data: data ?? null };
}

function asCategories(
  data: MarketplaceCategoryListResponse["data"],
  message = "Berhasil",
): MarketplaceCategoryListResponse {
  return { success: true, message, data: data ?? [] };
}

function asProducts(
  data: MarketplaceProductListResponse["data"],
  message = "Berhasil",
): MarketplaceProductListResponse {
  return { success: true, message, data: data ?? [] };
}

function asProduct(
  data: MarketplaceProductDetailResponse["data"],
  message = "Berhasil",
): MarketplaceProductDetailResponse {
  return { success: true, message, data: data ?? null };
}

function wait<T>(value: T, ms = 220): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

function productsQuery(params?: MarketplaceProductListParams) {
  const search = new URLSearchParams();
  if (params?.q?.trim()) search.set("q", params.q.trim());
  if (params?.categoryId) search.set("category_id", params.categoryId);
  const query = search.toString();
  return query ? `?${query}` : "";
}

async function postJson<T>(path: string, body?: unknown) {
  return fetchApi<T>(path, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
    requireAuth: true,
  });
}

async function getJson<T>(path: string) {
  return fetchApi<T>(path, { method: "GET", requireAuth: true });
}

async function mutateFirst<T>(
  paths: string[],
  method: "POST" | "PATCH" | "DELETE",
  parse: (raw: unknown) => T,
  body?: unknown,
) {
  let lastError: unknown;
  for (const path of paths) {
    let raw: unknown;
    try {
      raw = await fetchApi<unknown>(path, {
        method,
        body: body === undefined ? undefined : JSON.stringify(body),
        requireAuth: true,
      });
    } catch (err) {
      lastError = err;
      continue;
    }
    return parse(raw);
  }
  throw lastError instanceof Error ? lastError : new Error("Gagal memproses marketplace.");
}

function unwrapFavorites(raw: MarketplaceFavoriteListResponse): MarketplaceProduct[] {
  const rows = raw.data ?? [];
  const products: MarketplaceProduct[] = [];
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const candidate =
      "product" in row && row.product && typeof row.product === "object"
        ? row.product
        : row;
    const parsed = marketplaceProductSchema.safeParse(candidate);
    if (parsed.success) {
      rememberMarketplaceMediaFromProduct(parsed.data);
      products.push(parsed.data);
    }
  }
  return products;
}

async function getFirst<T>(paths: string[], parse: (raw: unknown) => T) {
  let lastError: unknown;
  for (const path of paths) {
    try {
      const raw = await getJson<unknown>(path);
      return parse(raw);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Gagal memuat data marketplace.");
}

function imageCandidates(path: string) {
  const publicUrl = resolveMarketplaceMediaUrl(path);
  const trimmed = path.replace(/^\/+/, "");
  const encoded = encodeURIComponent(trimmed);
  const base = getApiBaseUrl();
  const urls: string[] = [];
  if (publicUrl.startsWith("http://") || publicUrl.startsWith("https://")) {
    urls.push(publicUrl);
  }
  if (typeof window !== "undefined") {
    urls.push(`${window.location.origin}/api/pwa-media?path=${encoded}`);
  }
  urls.push(`${base}/storage/${trimmed}`, `${base}/${trimmed}`);
  return [...new Set(urls)];
}

function productSizeBody(payload: { size_id?: string; size?: string }) {
  const sizeId = payload.size_id?.trim();
  const sizeName = payload.size?.trim();
  if (!sizeId && !sizeName) return {};
  return {
    ...(sizeId
      ? {
          size_id: sizeId,
          product_size_id: sizeId,
          marketplace_product_size_id: sizeId,
        }
      : {}),
    ...(sizeName ? { size: sizeName } : {}),
  };
}

function rememberCartMedia(items: { product?: { image_path?: string | null } | null; variant?: { image_path?: string | null } | null }[] = []) {
  for (const item of items) {
    rememberMarketplaceMediaUrl(item.product?.image_path);
    rememberMarketplaceMediaUrl(item.variant?.image_path);
  }
}

function parseCartResponse(raw: unknown) {
  const parsed = marketplaceCartResponseSchema.safeParse(raw);
  if (parsed.success) {
    rememberCartMedia(parsed.data.data?.items);
    return parsed.data;
  }

  if (!raw || typeof raw !== "object") {
    throw new Error("Gagal memuat keranjang.");
  }

  const envelope = raw as Record<string, unknown>;
  const data = envelope.data;
  if (!data || typeof data !== "object") {
    return { success: true as const, message: "Berhasil", data: { items: [] } };
  }

  const cart = data as Record<string, unknown>;
  const itemsRaw = Array.isArray(cart.items) ? cart.items : [];
  const items = itemsRaw.flatMap((item) => {
    const next = marketplaceCartItemSchema.safeParse(item);
    return next.success ? [next.data] : [];
  });
  rememberCartMedia(items);
  return {
    success: true as const,
    message: typeof envelope.message === "string" ? envelope.message : "Berhasil",
    data: { ...cart, items },
    meta: envelope.meta ?? null,
  };
}

function salvageOrderItems(rawItems: unknown) {
  if (!Array.isArray(rawItems)) return [];
  return rawItems.flatMap((item) => {
    const parsed = marketplaceOrderItemSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

function salvageOrder(raw: unknown) {
  const parsed = marketplaceOrderSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;
  if (record.id == null) return null;
  const items = salvageOrderItems(record.order_items ?? record.items);
  const fallback = marketplaceOrderSchema.safeParse({
    ...record,
    items,
    order_items: items,
  });
  return fallback.success ? fallback.data : null;
}

function parseOrderResponse(raw: unknown): MarketplaceOrderResponse {
  const parsed = marketplaceOrderResponseSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  if (!raw || typeof raw !== "object") {
    throw new Error("Gagal memuat pesanan.");
  }
  const envelope = raw as Record<string, unknown>;
  const order = salvageOrder(envelope.data);
  if (!order) throw new Error("Gagal memuat pesanan.");
  return {
    success: true,
    message: typeof envelope.message === "string" ? envelope.message : "Berhasil",
    data: order,
    meta: envelope.meta ?? null,
  };
}

function parseOrderList(raw: unknown): MarketplaceOrderListResponse {
  const parsed = marketplaceOrderListResponseSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  if (!raw || typeof raw !== "object") {
    throw new Error("Gagal memuat riwayat pesanan.");
  }
  const envelope = raw as Record<string, unknown>;
  const rows = Array.isArray(envelope.data) ? envelope.data : [];
  const data = rows.flatMap((row) => {
    const order = salvageOrder(row);
    return order ? [order] : [];
  });
  return {
    success: true,
    message: typeof envelope.message === "string" ? envelope.message : "Berhasil",
    data,
    meta: envelope.meta ?? null,
  };
}

async function fetchAsImage(url: string) {
  const token = tokenStore.get();
  const response = await guardedFetch(url, {
    method: "GET",
    headers: {
      Accept: "image/*,application/octet-stream,*/*",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!response.ok) return null;
  const type = response.headers.get("content-type") || "";
  if (type.includes("application/json") || type.includes("text/html")) return null;
  const blob = await response.blob();
  if (blob.size < 64) return null;
  if (type.startsWith("image/") || blob.type.startsWith("image/") || type.includes("octet-stream")) {
    return URL.createObjectURL(blob);
  }
  return null;
}

export const marketplaceService = {
  listCategories: async () => {
    if (!MARKETPLACE_CATALOG_API_ENABLED) {
      return wait(asCategories(getMockMarketplaceCategories()));
    }
    return getFirst(CATEGORY_PATHS, (raw) => marketplaceCategoryListResponseSchema.parse(raw));
  },

  listProducts: async (params?: MarketplaceProductListParams) => {
    if (!MARKETPLACE_CATALOG_API_ENABLED) {
      return wait(asProducts(getMockMarketplaceProducts(params)));
    }
    const query = productsQuery(params);
    return getFirst(
      PRODUCT_LIST_PATHS.map((path) => `${path}${query}`),
      (raw) => {
        const parsed = marketplaceProductListResponseSchema.parse(raw);
        for (const product of parsed.data ?? []) {
          rememberMarketplaceMediaFromProduct(product);
        }
        return parsed;
      },
    );
  },

  getProduct: async (productId: string) => {
    if (!MARKETPLACE_CATALOG_API_ENABLED) {
      return wait(asProduct(getMockMarketplaceProduct(productId)));
    }
    return getFirst(PRODUCT_DETAIL_PATHS(productId), (raw) => {
      const parsed = marketplaceProductDetailResponseSchema.parse(raw);
      rememberMarketplaceMediaFromProduct(parsed.data);
      return parsed;
    });
  },

  loadProductImage: async (path: string) => {
    const trimmed = path.trim();
    if (!trimmed) return null;
    if (
      trimmed.startsWith("data:") ||
      trimmed.startsWith("blob:") ||
      trimmed.startsWith("/")
    ) {
      return trimmed;
    }

    const publicUrl = resolveMarketplaceMediaUrl(trimmed);
    if (publicUrl.startsWith("http://") || publicUrl.startsWith("https://")) {
      return publicUrl;
    }

    for (const url of imageCandidates(trimmed)) {
      try {
        const imageUrl = await fetchAsImage(url);
        if (imageUrl) return imageUrl;
      } catch {
        // try next candidate
      }
    }

    return null;
  },

  listOrders: async () => {
    if (!MARKETPLACE_ORDER_API_ENABLED) {
      return wait({
        success: true,
        message: "Berhasil",
        data: [],
        meta: null,
      } satisfies MarketplaceOrderListResponse);
    }

    let lastError: unknown;
    for (const path of ORDER_CREATE_PATHS) {
      try {
        const raw = await getJson<unknown>(path);
        return parseOrderList(raw);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError instanceof Error ? lastError : new Error("Gagal memuat riwayat pesanan.");
  },

  createOrder: async (payload: CreateMarketplaceOrderPayload) => {
    const items: CreateMarketplaceOrderPayload["items"] = [];
    for (const item of payload.items) {
      if (item.variant_id || item.variant_size_id || item.size_id) {
        items.push(item);
        continue;
      }
      try {
        const detail = await marketplaceService.getProduct(item.product_id);
        const size = pickProductSize(detail.data?.sizes);
        items.push(
          size
            ? { ...item, size_id: size.id, size: size.size }
            : item,
        );
      } catch {
        items.push(item);
      }
    }

    const body = {
      items: items.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        ...(item.variant_id ? { variant_id: item.variant_id } : {}),
        ...(item.variant_size_id ? { variant_size_id: item.variant_size_id } : {}),
        ...productSizeBody(item),
      })),
    };

    if (!MARKETPLACE_ORDER_API_ENABLED) {
      return wait(asOrder(createMockMarketplaceOrder(payload), "Pesanan dibuat."));
    }

    let lastError: unknown;
    for (const path of ORDER_CREATE_PATHS) {
      let raw: unknown;
      try {
        raw = await postJson<unknown>(path, body);
      } catch (err) {
        lastError = err;
        continue;
      }
      return parseOrderResponse(raw);
    }
    throw lastError instanceof Error ? lastError : new Error("Gagal membuat pesanan.");
  },

  getOrder: async (orderId: string) => {
    if (!MARKETPLACE_ORDER_API_ENABLED) {
      const order = getMockMarketplaceOrder(orderId);
      if (!order) {
        return wait(asOrder(null, "Pesanan tidak ditemukan."));
      }
      return wait(asOrder(order));
    }

    let lastError: unknown;
    for (const path of ORDER_DETAIL_PATHS(orderId)) {
      try {
        const raw = await getJson<unknown>(path);
        return parseOrderResponse(raw);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError instanceof Error ? lastError : new Error("Gagal memuat pesanan.");
  },

  cancelOrder: async (orderId: string) => {
    if (!MARKETPLACE_ORDER_API_ENABLED) {
      const order = cancelMockMarketplaceOrder(orderId);
      if (!order) {
        return wait(asOrder(null, "Pesanan tidak ditemukan."));
      }
      return wait(asOrder(order, "Pesanan dibatalkan."));
    }

    let lastError: unknown;
    for (const path of ORDER_CANCEL_PATHS(orderId)) {
      try {
        const raw = await postJson<unknown>(path);
        return parseOrderResponse(raw);
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError instanceof Error ? lastError : new Error("Gagal membatalkan pesanan.");
  },

  listFavorites: async () => {
    const parsed = await getFirst(FAVORITE_LIST_PATHS, (raw) =>
      marketplaceFavoriteListResponseSchema.parse(raw),
    );
    return unwrapFavorites(parsed);
  },

  addFavorite: async (productId: string) => {
    return mutateFirst(FAVORITE_TOGGLE_PATHS(productId), "POST", (raw) => {
      const parsed = marketplaceProductDetailResponseSchema.safeParse(raw);
      return parsed.success ? parsed.data : { success: true, data: null };
    });
  },

  removeFavorite: async (productId: string) => {
    return mutateFirst(FAVORITE_TOGGLE_PATHS(productId), "DELETE", (raw) => raw);
  },

  getCart: async () => {
    return getFirst(CART_PATHS, parseCartResponse);
  },

  addCartItem: async (payload: AddMarketplaceCartItemPayload) => {
    const body = {
      product_id: payload.product_id,
      quantity: payload.quantity,
      ...(payload.variant_id ? { variant_id: payload.variant_id } : {}),
      ...(payload.variant_size_id ? { variant_size_id: payload.variant_size_id } : {}),
      ...productSizeBody(payload),
    };
    return mutateFirst(CART_ITEM_PATHS, "POST", (raw) => {
      const parsed = marketplaceCartResponseSchema.safeParse(raw);
      return parsed.success ? parsed.data : { success: true, data: null };
    }, body);
  },

  updateCartItem: async (cartItemId: string, quantity: number) => {
    return mutateFirst(
      CART_ITEM_DETAIL_PATHS(cartItemId),
      "PATCH",
      (raw) => {
        const parsed = marketplaceCartResponseSchema.safeParse(raw);
        return parsed.success ? parsed.data : { success: true, data: null };
      },
      { quantity },
    );
  },

  removeCartItem: async (cartItemId: string) => {
    return mutateFirst(CART_ITEM_DETAIL_PATHS(cartItemId), "DELETE", (raw) => raw);
  },

  clearCart: async () => {
    return mutateFirst(CART_PATHS, "DELETE", (raw) => raw);
  },

  getQris: async () => {
    return getFirst(QRIS_PATHS, (raw) => marketplaceQrisResponseSchema.parse(raw));
  },
};
