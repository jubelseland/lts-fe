import { create } from "zustand";
import type { CreateMarketplaceOrderItem } from "@/lib/api/marketplace/marketplace.schemas";

export type CartItemInput = {
  productId: string;
  variantId?: string | null;
  variantSizeId?: string | null;
  name: string;
  variantName?: string | null;
  size?: string | null;
  price: number;
  imagePath?: string | null;
  quantity?: number;
};

export interface CartItem extends Omit<CartItemInput, "quantity"> {
  id: string;
  quantity: number;
}

interface CartStore {
  items: CartItem[];
  addItem: (item: CartItemInput) => void;
  removeItem: (id: string) => void;
  updateQty: (id: string, qty: number) => void;
  clearCart: () => void;
  getTotalPrice: () => number;
  getTotalItems: () => number;
}

export function cartLineId(item: Pick<CartItemInput, "productId" | "variantId" | "variantSizeId">) {
  return [item.productId, item.variantId || "default", item.variantSizeId || "default"].join(":");
}

export function toCheckoutItems(items: CartItem[]): CreateMarketplaceOrderItem[] {
  return items.map((item) => ({
    product_id: item.productId,
    quantity: item.quantity,
    ...(item.variantId ? { variant_id: item.variantId } : {}),
    ...(item.variantSizeId ? { variant_size_id: item.variantSizeId } : {}),
  }));
}

export const useCartStore = create<CartStore>((set, get) => ({
  items: [],
  addItem: (newItem) => {
    const id = cartLineId(newItem);
    const quantity = Math.max(1, newItem.quantity ?? 1);
    set((state) => {
      const existingItem = state.items.find((item) => item.id === id);
      if (existingItem) {
        return {
          items: state.items.map((item) =>
            item.id === id ? { ...item, quantity: item.quantity + quantity } : item,
          ),
        };
      }
      return {
        items: [
          ...state.items,
          {
            ...newItem,
            id,
            quantity,
          },
        ],
      };
    });
  },
  removeItem: (id) => {
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
    }));
  },
  updateQty: (id, qty) => {
    if (qty <= 0) {
      set((state) => ({ items: state.items.filter((item) => item.id !== id) }));
      return;
    }
    set((state) => ({
      items: state.items.map((item) => (item.id === id ? { ...item, quantity: qty } : item)),
    }));
  },
  clearCart: () => set({ items: [] }),
  getTotalPrice: () => {
    return get().items.reduce((total, item) => total + item.price * item.quantity, 0);
  },
  getTotalItems: () => {
    return get().items.reduce((total, item) => total + item.quantity, 0);
  },
}));
