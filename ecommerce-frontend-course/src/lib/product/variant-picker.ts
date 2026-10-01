import type { ProductDetail, ProductVariant } from "@/types/api.types";

function variantOptionMap(variant: ProductVariant): Map<number, number> {
  const m = new Map<number, number>();
  for (const row of variant.optionValues || []) {
    const ov = row.optionValue;
    const oid = ov?.option?.id ?? ov?.optionId;
    const vid = ov?.id;
    if (oid != null && vid != null) {
      m.set(Number(oid), Number(vid));
    }
  }
  return m;
}

export function purchasableVariants(variants: ProductVariant[] | undefined): ProductVariant[] {
  if (!variants?.length) return [];
  return variants.filter((v) => v.isActive && v.stockQuantity > 0);
}

export function isOptionValueAvailable(
  variants: ProductVariant[] | undefined,
  optionId: number,
  valueId: number,
  currentVariant: ProductVariant | null,
): boolean {
  const list = purchasableVariants(variants);
  if (!list.length) return false;
  return list.some((v) => {
    const refs = variantOptionMap(v);
    if (refs.get(optionId) !== valueId) return false;
    if (!currentVariant) return true;
    const cur = variantOptionMap(currentVariant);
    for (const [oid, vid] of cur) {
      if (oid === optionId) continue;
      if (refs.get(oid) !== vid) return false;
    }
    return true;
  });
}

/** Chọn variant phù hợp sau khi đổi một option (ưu tiên giữ các option khác giống bản đang chọn). */
export function pickVariantAfterOptionChange(
  variants: ProductVariant[] | undefined,
  optionId: number,
  valueId: number,
  currentVariant: ProductVariant | null,
): ProductVariant | null {
  const list = purchasableVariants(variants).filter((v) => variantOptionMap(v).get(optionId) === valueId);
  if (!list.length) return null;
  if (!currentVariant) return list[0];
  const curMap = variantOptionMap(currentVariant);
  let best = list[0];
  let bestScore = -1;
  for (const v of list) {
    const vm = variantOptionMap(v);
    let score = 0;
    for (const [oid, vid] of curMap) {
      if (oid === optionId) continue;
      if (vm.get(oid) === vid) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }
  return best;
}

export function defaultVariantForProduct(product: ProductDetail | null): ProductVariant | null {
  if (!product?.hasVariants || !product.variants?.length) return null;
  const list = purchasableVariants(product.variants);
  if (list.length) return list[0];
  return product.variants[0] ?? null;
}

export function selectedOptionValueId(
  variant: ProductVariant | null,
  optionId: number,
): number | undefined {
  if (!variant) return undefined;
  for (const row of variant.optionValues || []) {
    const ov = row.optionValue;
    if (!ov) continue;
    const oid = ov.option?.id ?? ov.optionId;
    if (oid != null && Number(oid) === optionId && ov.id != null) {
      return Number(ov.id);
    }
  }
  return undefined;
}

export function optionSwatchHex(
  metadata: Record<string, unknown> | null | undefined,
): string | undefined {
  if (!metadata || typeof metadata !== "object") return undefined;
  const hex = metadata.hex ?? metadata.color;
  if (typeof hex === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex.trim())) {
    return hex.trim();
  }
  return undefined;
}
