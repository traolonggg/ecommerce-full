import type { ProductDetail, ProductVariant } from "@/types/api.types";

export function parseMoney(value: unknown): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const normalized = value.replace(/,/g, "").trim();
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof value === "bigint") return Number(value);
  return 0;
}

function sumVariantOptionModifiers(variant: ProductVariant): number {
  return (variant.optionValues ?? []).reduce((sum, row) => {
    return sum + parseMoney(row.optionValue?.priceModifier);
  }, 0);
}

export function resolveVariantUnitPrice(
  basePrice: number,
  variant: ProductVariant | null | undefined,
): number {
  if (!variant) return basePrice;

  if (variant.price != null) {
    const explicit = parseMoney(variant.price);
    if (explicit > 0) return explicit;
  }

  return basePrice + sumVariantOptionModifiers(variant);
}

export function resolveProductListingPrice(product: ProductDetail): number {
  const basePrice = parseMoney(product.price);
  if (!product.hasVariants || !product.variants?.length) return basePrice;

  const pool = product.variants.filter((v) => v.isActive);
  const variants = pool.length ? pool : product.variants;
  const prices = variants
    .map((v) => resolveVariantUnitPrice(basePrice, v))
    .filter((p) => p > 0);

  return prices.length ? Math.min(...prices) : basePrice;
}
