import { getProductById } from "@/lib/data/merchandise";
import type {
  CreateMarketplaceOrderPayload,
  MarketplaceCategory,
  MarketplaceOrder,
  MarketplaceOrderItem,
  MarketplaceProduct,
} from "./marketplace.schemas";

const MOCK_CATEGORY: MarketplaceCategory = {
  id: "01a077fa-249c-7138-8c58-066e4eefb592",
  tenant_id: "01a0656d-f897-72d0-b705-073b609004e0",
  sort_order: 1,
  is_active: true,
  created_at: "2026-09-06T18:27:57.000000Z",
  updated_at: "2026-09-06T18:27:57.000000Z",
  name: { id: "test", en: "test" },
  code: "test",
  icon: "fa-solid fa-shirt",
};

export const MOCK_MARKETPLACE_PRODUCTS: MarketplaceProduct[] = [
  {
    id: "01a0780d-aaa6-73ca-b2c8-ed634d8eb01f",
    tenant_id: "01a0656d-f897-72d0-b705-073b609004e0",
    marketplace_category_id: MOCK_CATEGORY.id,
    image_path: "marketplace-products/31b0afef-1ec9-46b3-bc38-9e024aa83a6c.webp",
    price: 100000,
    stock_quantity: 20,
    total_stock_quantity: 50,
    is_active: true,
    created_at: "2026-09-06T18:49:16.000000Z",
    updated_at: "2026-09-06T18:49:16.000000Z",
    name: { id: "test", en: "test" },
    description: { id: "test", en: "test" },
    is_favorite: false,
    category: MOCK_CATEGORY,
    sizes: [],
    variants: [
      {
        id: "01a0780d-aab0-73ac-8419-c0d5da683e71",
        tenant_id: "01a0656d-f897-72d0-b705-073b609004e0",
        marketplace_product_id: "01a0780d-aaa6-73ca-b2c8-ed634d8eb01f",
        is_active: true,
        created_at: "2026-09-06T18:49:16.000000Z",
        updated_at: "2026-09-06T18:49:16.000000Z",
        sku: "SKU-PRODUCT-HPIFSAPYMQHK",
        image_path: "marketplace-product-variants/67197233-8250-454a-9808-0110a6c1cb19.webp",
        name: "test hitam",
        sizes: [
          {
            id: "01a0780d-aab6-71bc-aa72-d06010b27171",
            tenant_id: "01a0656d-f897-72d0-b705-073b609004e0",
            marketplace_product_variant_id: "01a0780d-aab0-73ac-8419-c0d5da683e71",
            size: "L",
            price: 150000,
            stock_quantity: 30,
            is_active: true,
            created_at: "2026-09-06T18:49:16.000000Z",
            updated_at: "2026-09-06T18:49:16.000000Z",
          },
        ],
      },
    ],
  },
];

export function getMockMarketplaceCategories() {
  return [MOCK_CATEGORY];
}

export function getMockMarketplaceProducts(params?: { q?: string; categoryId?: string }) {
  const q = params?.q?.trim().toLowerCase();
  return MOCK_MARKETPLACE_PRODUCTS.filter((product) => {
    if (params?.categoryId && product.marketplace_category_id !== params.categoryId) return false;
    if (!q) return true;
    const name = typeof product.name === "string" ? product.name : `${product.name.id} ${product.name.en}`;
    return name.toLowerCase().includes(q);
  });
}

export function getMockMarketplaceProduct(id: string) {
  return MOCK_MARKETPLACE_PRODUCTS.find((product) => product.id === id) ?? null;
}

const STORAGE_KEY = "ssb-marketplace-orders-mock";

function readOrders(): MarketplaceOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as MarketplaceOrder[]) : [];
  } catch {
    return [];
  }
}

function writeOrders(orders: MarketplaceOrder[]) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
}

function makeId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `ord-${Date.now()}`;
}

function toOrderItem(payloadItem: CreateMarketplaceOrderPayload["items"][number]): MarketplaceOrderItem {
  const product = getProductById(payloadItem.product_id);
  const quantity = payloadItem.quantity;
  const unitPrice = product?.price ?? 0;

  return {
    id: `${payloadItem.product_id}-${payloadItem.variant_size_id || "default"}`,
    product_id: payloadItem.product_id,
    variant_id: payloadItem.variant_id,
    variant_size_id: payloadItem.variant_size_id,
    name: product?.name ?? "Merchandise",
    product_name: product?.shortName ?? product?.name,
    image: product?.image || null,
    image_path: product?.imagePath ?? null,
    quantity,
    price: unitPrice,
    unit_price: unitPrice,
    subtotal: unitPrice * quantity,
    size: "M",
  };
}

export function createMockMarketplaceOrder(payload: CreateMarketplaceOrderPayload): MarketplaceOrder {
  const items = payload.items.map(toOrderItem);
  const total = items.reduce((sum, item) => sum + (item.subtotal ?? 0), 0);
  const order: MarketplaceOrder = {
    id: makeId(),
    status: "checkout",
    total,
    total_amount: total,
    grand_total: total,
    items,
    created_at: new Date().toISOString(),
    paid_at: null,
    payment_method: "qris",
    qris_image_url: null,
  };

  writeOrders([order, ...readOrders().filter((item) => item.id !== order.id)]);
  return order;
}

export function getMockMarketplaceOrder(orderId: string): MarketplaceOrder | null {
  return readOrders().find((order) => order.id === orderId) ?? null;
}

export function cancelMockMarketplaceOrder(orderId: string): MarketplaceOrder | null {
  const orders = readOrders();
  const current = orders.find((order) => order.id === orderId);
  if (!current) return null;
  const updated: MarketplaceOrder = { ...current, status: "cancelled" };
  writeOrders(orders.map((order) => (order.id === orderId ? updated : order)));
  return updated;
}

export function markMockMarketplaceOrderPaid(orderId: string): MarketplaceOrder | null {
  const orders = readOrders();
  const current = orders.find((order) => order.id === orderId);
  if (!current) return null;
  const updated: MarketplaceOrder = {
    ...current,
    status: "success",
    paid_at: new Date().toISOString(),
  };
  writeOrders(orders.map((order) => (order.id === orderId ? updated : order)));
  return updated;
}
