import { z } from "zod";

const idSchema = z.union([z.string(), z.number()]).transform((v) => String(v));
const optionalIdSchema = idSchema.nullish();

const moneySchema = z
  .union([z.number(), z.string()])
  .transform((value) => {
    const amount = typeof value === "number" ? value : Number(value);
    return Number.isFinite(amount) ? amount : 0;
  });

export const localizedTextSchema = z.union([
  z.string(),
  z
    .object({
      id: z.string().nullable().optional(),
      en: z.string().nullable().optional(),
    })
    .passthrough(),
]);

export const marketplaceCategorySchema = z
  .object({
    id: idSchema,
    tenant_id: idSchema.optional(),
    sort_order: z.number().optional(),
    is_active: z.boolean().optional(),
    created_at: z.string().nullable().optional(),
    updated_at: z.string().nullable().optional(),
    name: localizedTextSchema,
    code: z.string().nullable().optional(),
    icon: z.string().nullable().optional(),
    size_scheme: z.string().nullable().optional(),
  })
  .passthrough();

const sizeLabelSchema = z.string().nullable().optional();

const itemProductCategorySchema = z
  .object({ size_scheme: z.string().nullable().optional() })
  .passthrough()
  .nullish();

export const marketplaceVariantSizeSchema = z
  .object({
    id: idSchema,
    tenant_id: idSchema.optional(),
    marketplace_product_variant_id: idSchema.optional(),
    size: z.string(),
    size_label: sizeLabelSchema,
    price: moneySchema,
    stock_quantity: z.number().optional().default(0),
    is_active: z.boolean().optional(),
    created_at: z.string().nullable().optional(),
    updated_at: z.string().nullable().optional(),
  })
  .passthrough();

export const marketplaceVariantSchema = z
  .object({
    id: idSchema,
    tenant_id: idSchema.optional(),
    marketplace_product_id: idSchema.optional(),
    is_active: z.boolean().optional(),
    created_at: z.string().nullable().optional(),
    updated_at: z.string().nullable().optional(),
    sku: z.string().nullable().optional(),
    image_path: z.string().nullable().optional(),
    name: z.string().nullable().optional(),
    sizes: z.array(marketplaceVariantSizeSchema).optional().default([]),
  })
  .passthrough();

export const marketplaceProductSchema = z
  .object({
    id: idSchema,
    tenant_id: idSchema.optional(),
    marketplace_category_id: idSchema.optional(),
    image_path: z.string().nullable().optional(),
    price: moneySchema,
    stock_quantity: z.number().optional().default(0),
    total_stock_quantity: z.number().optional(),
    is_active: z.boolean().optional(),
    created_at: z.string().nullable().optional(),
    updated_at: z.string().nullable().optional(),
    name: localizedTextSchema,
    description: localizedTextSchema.optional(),
    is_favorite: z.boolean().optional().default(false),
    category: marketplaceCategorySchema.nullable().optional(),
    sizes: z.array(marketplaceVariantSizeSchema).optional().default([]),
    variants: z.array(marketplaceVariantSchema).optional().default([]),
  })
  .passthrough();

export const marketplaceCategoryListResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.array(marketplaceCategorySchema).nullable().optional().default([]),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const marketplaceProductListResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.array(marketplaceProductSchema).nullable().optional().default([]),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const marketplaceProductDetailResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: marketplaceProductSchema.nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export type LocalizedText = z.infer<typeof localizedTextSchema>;
export type MarketplaceCategory = z.infer<typeof marketplaceCategorySchema>;
export type MarketplaceVariantSize = z.infer<typeof marketplaceVariantSizeSchema>;
export type MarketplaceVariant = z.infer<typeof marketplaceVariantSchema>;
export type MarketplaceProduct = z.infer<typeof marketplaceProductSchema>;
export type MarketplaceCategoryListResponse = z.infer<typeof marketplaceCategoryListResponseSchema>;
export type MarketplaceProductListResponse = z.infer<typeof marketplaceProductListResponseSchema>;
export type MarketplaceProductDetailResponse = z.infer<
  typeof marketplaceProductDetailResponseSchema
>;

export type MarketplaceProductListParams = {
  q?: string;
  categoryId?: string;
};

export const createMarketplaceOrderItemSchema = z.object({
  product_id: z.string().min(1),
  variant_id: z.string().min(1).optional(),
  variant_size_id: z.string().min(1).optional(),
  size_id: z.string().min(1).optional(),
  size: z.string().min(1).optional(),
  quantity: z.number().int().positive(),
});

export const createMarketplaceOrderPayloadSchema = z.object({
  items: z.array(createMarketplaceOrderItemSchema).min(1),
});

export const marketplaceOrderItemSchema = z
  .object({
    id: optionalIdSchema,
    product_id: optionalIdSchema,
    marketplace_product_id: optionalIdSchema,
    variant_id: optionalIdSchema,
    marketplace_product_variant_id: optionalIdSchema,
    variant_size_id: optionalIdSchema,
    marketplace_product_variant_size_id: optionalIdSchema,
    marketplace_product_size_id: optionalIdSchema,
    product_size_id: optionalIdSchema,
    size_id: optionalIdSchema,
    name: z.string().nullable().optional(),
    product_name: z.string().nullable().optional(),
    product_name_snapshot: localizedTextSchema.nullish(),
    variant_name_snapshot: z.string().nullable().optional(),
    size_snapshot: z.string().nullable().optional(),
    image: z.string().nullable().optional(),
    image_url: z.string().nullable().optional(),
    image_path: z.string().nullable().optional(),
    quantity: z.number().optional().default(1),
    price: moneySchema.nullish(),
    unit_price: moneySchema.nullish(),
    unit_price_snapshot: moneySchema.nullish(),
    subtotal: moneySchema.nullish(),
    size: z.string().nullable().optional(),
    color: z.string().nullable().optional(),
    product: z
      .object({
        id: optionalIdSchema,
        image_path: z.string().nullable().optional(),
        name: localizedTextSchema.optional(),
        price: moneySchema.optional(),
        category: itemProductCategorySchema,
      })
      .passthrough()
      .nullish(),
    variant: z
      .object({
        id: optionalIdSchema,
        image_path: z.string().nullable().optional(),
        name: z.string().nullable().optional(),
      })
      .passthrough()
      .nullish(),
    variant_size: z
      .object({
        id: optionalIdSchema,
        size: z.string().nullable().optional(),
        size_label: sizeLabelSchema,
        price: moneySchema.optional(),
        image_path: z.string().nullable().optional(),
      })
      .passthrough()
      .nullish(),
    product_size: z
      .object({
        id: optionalIdSchema,
        size: z.string().nullable().optional(),
        size_label: sizeLabelSchema,
        price: moneySchema.optional(),
      })
      .passthrough()
      .nullish(),
  })
  .passthrough();

export const marketplaceOrderSchema = z
  .object({
    id: idSchema,
    order_number: z.string().nullable().optional(),
    buyer_user_id: optionalIdSchema,
    status: z.string().nullable().optional().default("checkout"),
    total: moneySchema.nullish(),
    total_amount: moneySchema.nullish(),
    grand_total: moneySchema.nullish(),
    items: z.array(marketplaceOrderItemSchema).nullish(),
    order_items: z.array(marketplaceOrderItemSchema).nullish(),
    created_at: z.string().nullable().optional(),
    paid_at: z.string().nullable().optional(),
    completed_at: z.string().nullable().optional(),
    cancelled_at: z.string().nullable().optional(),
    payment_method: z.string().nullable().optional(),
    qris_image_url: z.string().nullable().optional(),
  })
  .passthrough();

export const marketplaceOrderResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: marketplaceOrderSchema.nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const marketplaceOrderListResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.array(marketplaceOrderSchema).nullable().optional().default([]),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export type CreateMarketplaceOrderItem = z.infer<typeof createMarketplaceOrderItemSchema>;
export type CreateMarketplaceOrderPayload = z.infer<typeof createMarketplaceOrderPayloadSchema>;
export type MarketplaceOrderItem = z.infer<typeof marketplaceOrderItemSchema>;
export type MarketplaceOrder = z.infer<typeof marketplaceOrderSchema>;
export type MarketplaceOrderResponse = z.infer<typeof marketplaceOrderResponseSchema>;
export type MarketplaceOrderListResponse = z.infer<typeof marketplaceOrderListResponseSchema>;

export const marketplaceCartItemSchema = z
  .object({
    id: idSchema,
    marketplace_product_id: optionalIdSchema,
    product_id: optionalIdSchema,
    marketplace_product_variant_id: optionalIdSchema,
    variant_id: optionalIdSchema,
    marketplace_product_variant_size_id: optionalIdSchema,
    variant_size_id: optionalIdSchema,
    marketplace_product_size_id: optionalIdSchema,
    product_size_id: optionalIdSchema,
    size_id: optionalIdSchema,
    quantity: z.number().optional().default(1),
    price: moneySchema.nullish(),
    unit_price: moneySchema.nullish(),
    size: z.unknown().optional(),
    product: z
      .object({
        id: optionalIdSchema,
        image_path: z.string().nullable().optional(),
        name: localizedTextSchema.optional(),
        price: moneySchema.optional(),
        category: itemProductCategorySchema,
        sizes: z.array(marketplaceVariantSizeSchema).optional().default([]),
      })
      .passthrough()
      .nullish(),
    variant: z
      .object({
        id: optionalIdSchema,
        image_path: z.string().nullable().optional(),
        name: z.string().nullable().optional(),
      })
      .passthrough()
      .nullish(),
    variant_size: z
      .object({
        id: optionalIdSchema,
        size: z.string().nullable().optional(),
        size_label: sizeLabelSchema,
        price: moneySchema.optional(),
      })
      .passthrough()
      .nullish(),
    product_size: z
      .object({
        id: optionalIdSchema,
        size: z.string().nullable().optional(),
        size_label: sizeLabelSchema,
        price: moneySchema.optional(),
      })
      .passthrough()
      .nullish(),
  })
  .passthrough();

export const marketplaceCartSchema = z
  .object({
    id: idSchema.optional(),
    tenant_id: idSchema.optional(),
    user_id: idSchema.optional(),
    status: z.string().optional(),
    items: z.array(marketplaceCartItemSchema).optional().default([]),
  })
  .passthrough();

export const marketplaceCartResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: marketplaceCartSchema.nullable().optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const addMarketplaceCartItemPayloadSchema = z.object({
  product_id: z.string().min(1),
  variant_id: z.string().min(1).optional(),
  variant_size_id: z.string().min(1).optional(),
  size_id: z.string().min(1).optional(),
  size: z.string().min(1).optional(),
  quantity: z.number().int().positive(),
});

export const marketplaceFavoriteListResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z.array(z.unknown()).nullable().optional().default([]),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export const marketplaceQrisResponseSchema = z
  .object({
    success: z.boolean().optional(),
    message: z.string().optional(),
    data: z
      .object({
        photo_qris: z.string().nullable().optional(),
        qris_url: z.string().nullable().optional(),
        image_url: z.string().nullable().optional(),
        image_path: z.string().nullable().optional(),
      })
      .passthrough()
      .nullable()
      .optional(),
    meta: z.unknown().nullable().optional(),
  })
  .passthrough();

export type MarketplaceCartItem = z.infer<typeof marketplaceCartItemSchema>;
export type MarketplaceCart = z.infer<typeof marketplaceCartSchema>;
export type MarketplaceCartResponse = z.infer<typeof marketplaceCartResponseSchema>;
export type AddMarketplaceCartItemPayload = z.infer<typeof addMarketplaceCartItemPayloadSchema>;
export type MarketplaceFavoriteListResponse = z.infer<typeof marketplaceFavoriteListResponseSchema>;
export type MarketplaceQrisResponse = z.infer<typeof marketplaceQrisResponseSchema>;
