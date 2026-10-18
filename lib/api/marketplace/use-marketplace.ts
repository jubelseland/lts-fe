import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isWaitingOrder, resolveMarketplaceMediaUrl } from "./marketplace.catalog";
import { marketplaceService } from "./marketplace.service";
import type {
  AddMarketplaceCartItemPayload,
  CreateMarketplaceOrderPayload,
  MarketplaceProduct,
  MarketplaceProductListParams,
} from "./marketplace.schemas";

export const marketplaceQueryKeys = {
  all: ["marketplace"] as const,
  catalog: ["marketplace", "catalog"] as const,
  categories: ["marketplace", "categories"] as const,
  products: (params?: MarketplaceProductListParams) =>
    ["marketplace", "products", params?.q ?? "", params?.categoryId ?? ""] as const,
  product: (id: string) => ["marketplace", "products", "detail", id] as const,
  image: (path: string) => ["marketplace", "image", path] as const,
  orders: ["marketplace", "orders"] as const,
  order: (id: string) => ["marketplace", "orders", id] as const,
  favorites: ["marketplace", "favorites"] as const,
  cart: ["marketplace", "cart"] as const,
  qris: ["marketplace", "qris"] as const,
};

function invalidateProductStock(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ["marketplace", "products"] });
  queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.favorites });
}

export function useMarketplaceCategories() {
  return useQuery({
    queryKey: marketplaceQueryKeys.categories,
    queryFn: async () => {
      const response = await marketplaceService.listCategories();
      return (response.data ?? []).filter((item) => item.is_active !== false);
    },
  });
}

export function useMarketplaceProducts(params?: MarketplaceProductListParams) {
  return useQuery({
    queryKey: marketplaceQueryKeys.products(params),
    queryFn: async () => {
      const response = await marketplaceService.listProducts(params);
      return (response.data ?? []).filter((item) => item.is_active !== false);
    },
  });
}

export function useMarketplaceProductImage(path?: string | null) {
  const resolved = resolveMarketplaceMediaUrl(path) || null;
  const direct = resolved
    ? resolved.startsWith("http://") ||
      resolved.startsWith("https://") ||
      resolved.startsWith("data:") ||
      resolved.startsWith("blob:") ||
      resolved.startsWith("/")
    : false;

  const query = useQuery({
    queryKey: marketplaceQueryKeys.image(resolved || "none"),
    enabled: Boolean(resolved) && !direct,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      if (!resolved) return null;
      return marketplaceService.loadProductImage(resolved);
    },
  });

  if (resolved && direct) {
    return { data: resolved, isPending: false as const };
  }

  return query;
}

export function useMarketplaceProduct(productId?: string | null) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: marketplaceQueryKeys.product(productId || "none"),
    enabled: Boolean(productId),
    queryFn: async () => {
      if (!productId) return null;
      const response = await marketplaceService.getProduct(productId);
      return response.data ?? null;
    },
    placeholderData: () => {
      if (!productId) return undefined;
      const matches = queryClient.getQueriesData<MarketplaceProduct[]>({
        queryKey: ["marketplace", "products"],
      });
      for (const [, products] of matches) {
        if (!Array.isArray(products)) continue;
        const found = products.find((item) => item.id === productId);
        if (found) return found;
      }
      return undefined;
    },
  });
}

export function useMarketplaceOrders() {
  return useQuery({
    queryKey: marketplaceQueryKeys.orders,
    queryFn: async () => {
      const response = await marketplaceService.listOrders();
      return response.data ?? [];
    },
  });
}

export function useCreateMarketplaceOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateMarketplaceOrderPayload) => {
      return marketplaceService.createOrder(payload);
    },
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.orders });
      queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.cart });
      invalidateProductStock(queryClient);
      if (response.data?.id) {
        queryClient.setQueryData(marketplaceQueryKeys.order(response.data.id), response.data);
      }
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.cart });
      invalidateProductStock(queryClient);
    },
  });
}

export function useMarketplaceOrder(orderId?: string | null) {
  return useQuery({
    queryKey: marketplaceQueryKeys.order(orderId || "none"),
    enabled: Boolean(orderId),
    refetchInterval: (query) => (isWaitingOrder(query.state.data) ? 8000 : false),
    refetchIntervalInBackground: true,
    queryFn: async () => {
      if (!orderId) return null;
      const response = await marketplaceService.getOrder(orderId);
      return response.data ?? null;
    },
  });
}

export function useCancelMarketplaceOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (orderId: string) => {
      return marketplaceService.cancelOrder(orderId);
    },
    onSuccess: (response, orderId) => {
      queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.orders });
      queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.cart });
      queryClient.setQueryData(marketplaceQueryKeys.order(orderId), response.data ?? null);
      invalidateProductStock(queryClient);
    },
  });
}

export function useMarketplaceFavorites() {
  return useQuery({
    queryKey: marketplaceQueryKeys.favorites,
    queryFn: () => marketplaceService.listFavorites(),
  });
}

export function useToggleMarketplaceFavorite() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ productId, favorite }: { productId: string; favorite: boolean }) => {
      if (favorite) {
        await marketplaceService.removeFavorite(productId);
        return { productId, favorite: false };
      }
      await marketplaceService.addFavorite(productId);
      return { productId, favorite: true };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.favorites });
      queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.catalog });
      queryClient.invalidateQueries({ queryKey: ["marketplace", "products"] });
    },
  });
}

export function useMarketplaceCart() {
  return useQuery({
    queryKey: marketplaceQueryKeys.cart,
    queryFn: async () => {
      const response = await marketplaceService.getCart();
      return response.data ?? { items: [] };
    },
  });
}

export function useAddMarketplaceCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AddMarketplaceCartItemPayload) => {
      return marketplaceService.addCartItem(payload);
    },
    onSuccess: (response) => {
      if (response.data) {
        queryClient.setQueryData(marketplaceQueryKeys.cart, response.data);
      }
      queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.cart });
      invalidateProductStock(queryClient);
    },
    onError: () => {
      invalidateProductStock(queryClient);
    },
  });
}

export function useUpdateMarketplaceCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ cartItemId, quantity }: { cartItemId: string; quantity: number }) => {
      if (quantity <= 0) {
        return marketplaceService.removeCartItem(cartItemId);
      }
      return marketplaceService.updateCartItem(cartItemId, quantity);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.cart });
      invalidateProductStock(queryClient);
    },
  });
}

export function useRemoveMarketplaceCartItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (cartItemId: string) => marketplaceService.removeCartItem(cartItemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.cart });
      invalidateProductStock(queryClient);
    },
  });
}

export function useClearMarketplaceCart() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => marketplaceService.clearCart(),
    onSuccess: () => {
      queryClient.setQueryData(marketplaceQueryKeys.cart, { items: [] });
      queryClient.invalidateQueries({ queryKey: marketplaceQueryKeys.cart });
      invalidateProductStock(queryClient);
    },
  });
}

export function useMarketplaceQris(enabled = true) {
  return useQuery({
    queryKey: marketplaceQueryKeys.qris,
    enabled,
    staleTime: 7 * 60 * 1000,
    refetchInterval: enabled ? 8 * 60 * 1000 : false,
    queryFn: async () => {
      const response = await marketplaceService.getQris();
      return response.data ?? null;
    },
  });
}
