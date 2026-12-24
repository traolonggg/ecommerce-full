import { useEffect, useMemo, useRef, useState } from "react";
import type {
  ProductDetail,
  ProductOption,
  ProductVariant,
} from "@/types/api.types";
import { defaultVariantForProduct } from "@/lib/product/variant-picker";
import { resolveVariantUnitPrice } from "@/lib/product/product-price";

export function useProductVariant(product: ProductDetail | undefined | null) {
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    null,
  );
  const [rawQuantity, setSelectedQuantity] = useState(1);
  const initProductIdRef = useRef<number | null>(null);

  const selectedVariant: ProductVariant | null = useMemo(() => {
    if (!product?.hasVariants || !product.variants?.length) return null;
    return (
      product.variants.find((v) => v.id === selectedVariantId) ??
      defaultVariantForProduct(product)
    );
  }, [product, selectedVariantId]);

  const sortedVariantOptions = useMemo((): ProductOption[] => {
    if (!product?.options?.length) return [];
    return [...product.options].sort(
      (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
    );
  }, [product]);

  const displayImageUrl = useMemo(() => {
    if (!product) return "";
    if (selectedVariant?.imageUrl) return selectedVariant.imageUrl;
    const vi = product.images?.find(
      (img) => img.variantId != null && img.variantId === selectedVariant?.id,
    );
    // Ưu tiên ảnh từ product_images table, fallback về imageUrl field
    const primaryImage = product.images?.find((img) => img.isPrimary) || product.images?.[0];
    return vi?.imageUrl || primaryImage?.imageUrl || product.imageUrl || "";
  }, [product, selectedVariant]);

  const variantSelectionLabel = useMemo(() => {
    if (!selectedVariant?.optionValues?.length) return "";
    return selectedVariant.optionValues
      .map((item) => {
        const n = item.optionValue?.option?.name ?? "";
        const l = item.optionValue?.label || item.optionValue?.value || "";
        return l ? (n ? `${n}: ${l}` : l) : "";
      })
      .filter(Boolean)
      .join(" - ");
  }, [selectedVariant]);

  useEffect(() => {
    if (!product || initProductIdRef.current === product.id) return;
    initProductIdRef.current = product.id;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedVariantId(
      product.hasVariants && product.variants?.length
        ? (defaultVariantForProduct(product)?.id ?? null)
        : null,
    );
  }, [product]);

  const currentStock =
    selectedVariant?.stockQuantity ?? product?.stockQuantity ?? 0;
  const currentPrice = product
    ? resolveVariantUnitPrice(product.price, selectedVariant)
    : 0;
  const currentCompareAtPrice =
    selectedVariant?.compareAtPrice != null
      ? Number(selectedVariant.compareAtPrice)
      : (product?.compareAtPrice ?? 0);

  const selectedQuantity =
    currentStock <= 0 ? 1 : Math.min(rawQuantity, currentStock);

  return {
    selectedVariant,
    sortedVariantOptions,
    displayImageUrl,
    variantSelectionLabel,
    setSelectedVariantId,
    selectedQuantity,
    setSelectedQuantity,
    currentStock,
    currentPrice,
    currentCompareAtPrice,
  };
}
