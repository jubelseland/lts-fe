export const MARKETPLACE_SIZE_SCHEMES = ["apparel", "shoe", "ball", "accessory", "one_size"] as const;

export type MarketplaceSizeScheme = (typeof MARKETPLACE_SIZE_SCHEMES)[number];

export type MarketplaceSizeLike = {
  size?: string | null;
  size_label?: string | null;
};

export type MarketplaceSizeChoice = { value: string; label: string };

export function toMarketplaceSizeScheme(value: unknown): MarketplaceSizeScheme | null {
  return typeof value === "string" && (MARKETPLACE_SIZE_SCHEMES as readonly string[]).includes(value)
    ? (value as MarketplaceSizeScheme)
    : null;
}

export function isAllSizeToken(size?: string | null) {
  const compact = (size || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  return (
    compact === "ALL_SIZE" ||
    compact === "ALLSIZE" ||
    compact === "FREE_SIZE" ||
    compact === "ONE_SIZE" ||
    compact === "ONESIZE"
  );
}

/** Fallback label when the API did not send `size_label`, e.g. an order's size snapshot. */
export function formatMarketplaceSize(size?: string | null, scheme?: MarketplaceSizeScheme | null) {
  const value = size?.trim() || "";
  if (!value) return "";
  if (isAllSizeToken(value)) return "All Size";
  if (scheme === "ball" && /^\d+$/.test(value)) return `Size ${value}`;
  return value;
}

export function marketplaceSizeLabel(
  size: MarketplaceSizeLike | null | undefined,
  scheme?: MarketplaceSizeScheme | null,
) {
  return size?.size_label?.trim() || formatMarketplaceSize(size?.size, scheme);
}

function isSingleAllSize(sizes: { size: string }[]) {
  return sizes.length === 1 && isAllSizeToken(sizes[0]?.size);
}

/** Sizes the buyer has to choose from. A product sold only as All Size needs no picker. */
export function sizePickerChoices(
  sizes: (MarketplaceSizeLike & { size: string })[],
  scheme?: MarketplaceSizeScheme | null,
): MarketplaceSizeChoice[] {
  if (isSingleAllSize(sizes)) return [];
  return sizes.map((size) => ({ value: size.size, label: marketplaceSizeLabel(size, scheme) }));
}

/** Keeps a pick that is still offered; preselects only when there is a single size to choose. */
export function nextPickedSize(choices: MarketplaceSizeChoice[], current: string | null) {
  if (current && choices.some((choice) => choice.value === current)) return current;
  return choices.length === 1 ? (choices[0]?.value ?? null) : null;
}

/** The size record to send to the cart: the picked one, or the only All Size record. */
export function resolvePickedSize<T extends { size: string }>(sizes: T[], selected: string | null) {
  if (selected) {
    const exact = sizes.find((size) => size.size === selected);
    if (exact) return exact;
  }
  return isSingleAllSize(sizes) ? sizes[0] : undefined;
}
