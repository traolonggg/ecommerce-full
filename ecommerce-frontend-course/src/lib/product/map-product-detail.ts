import type { ProductDetail } from "@/types/api.types";
import { parseMoney, resolveProductListingPrice, resolveVariantUnitPrice } from "@/lib/product/product-price";

export function mapApiResponseToProductDetail(response: unknown): ProductDetail {
  const r = response as Record<string, unknown> | null | undefined;
  if (!r || r.id == null || r.name == null) {
    throw new Error("Product not found");
  }

  const images = (r.images as Array<Record<string, unknown>> | undefined) || [];
  const primaryImage =
    images.find((img) => img.isPrimary) || images[0];
  const fallbackPrice = parseMoney(r.price);
  const fallbackCompareAtPrice = parseMoney(r.compareAtPrice);

  const options =
    (r.options as Array<Record<string, unknown>> | undefined)?.map((opt) => ({
      id: Number(opt.id),
      name: String(opt.name ?? ""),
      type: String(opt.type ?? "text"),
      displayOrder: Number(opt.displayOrder ?? 0),
      values:
        (opt.values as Array<Record<string, unknown>> | undefined)?.map((val) => ({
          id: Number(val.id),
          value: String(val.value ?? ""),
          label: String(val.label ?? ""),
          priceModifier: parseFloat(String(val.priceModifier ?? 0)) || 0,
          displayOrder: Number(val.displayOrder ?? 0),
          optionId: val.optionId != null ? Number(val.optionId) : Number(opt.id),
          metadata: (val.metadata as Record<string, unknown> | null | undefined) ?? null,
        })) || [],
    })) || [];
  const variants =
    (r.variants as Array<Record<string, unknown>> | undefined)?.map((variant) => {
      const rawOv =
        (variant.optionValues as Array<Record<string, unknown>> | undefined) || [];
      const optionValues = rawOv.map((row) => {
        const ov = row.optionValue as Record<string, unknown> | undefined;
        const opt = ov?.option as Record<string, unknown> | undefined;
        return {
          optionValue: ov
            ? {
                id: ov.id != null ? Number(ov.id) : undefined,
                optionId: ov.optionId != null ? Number(ov.optionId) : undefined,
                value: String(ov.value ?? ""),
                label: String(ov.label ?? ""),
                priceModifier: parseMoney(ov.priceModifier),
                metadata:
                  (ov.metadata as Record<string, unknown> | null | undefined) ?? null,
                option: opt
                  ? {
                      id: opt.id != null ? Number(opt.id) : undefined,
                      name: String(opt.name ?? ""),
                    }
                  : undefined,
              }
            : undefined,
        };
      });
      const draft = {
        id: Number(variant.id),
        sku: String(variant.sku ?? ""),
        slug: String(variant.slug ?? ""),
        barcode: String(variant.barcode ?? ""),
        price:
          variant.price == null ? null : parseMoney(variant.price),
        compareAtPrice:
          variant.compareAtPrice == null
            ? null
            : parseMoney(variant.compareAtPrice),
        stockQuantity: Number(variant.stockQuantity) || 0,
        lowStockThreshold: Number(variant.lowStockThreshold ?? 0),
        weight:
          variant.weight == null ? null : parseMoney(variant.weight),
        imageUrl:
          variant.imageUrl == null ? null : String(variant.imageUrl ?? ""),
        isActive: (variant.isActive as boolean) ?? true,
        optionValues,
      };
      return {
        ...draft,
        price: resolveVariantUnitPrice(fallbackPrice, draft),
      };
    }) || [];
  const rawAttrs =
    (r.attributes as Array<Record<string, unknown>> | undefined) || [];
  const attributes: ProductDetail["attributes"] = rawAttrs.map((row, i) => ({
    id: Number(row.id ?? i),
    key: String(row.key ?? ""),
    value: String(row.value ?? ""),
    group: row.group != null ? String(row.group) : null,
    displayOrder: Number(row.displayOrder ?? i),
    isFilterable: Boolean(row.isFilterable),
  }));
  const hasVariants = Boolean(r.hasVariants ?? variants.length > 0);
  const totalVariantStock = variants.reduce(
    (acc, variant) => acc + (variant.isActive ? variant.stockQuantity : 0),
    0,
  );

  const product: ProductDetail = {
    id: Number(r.id),
    name: String(r.name),
    slug: String(r.slug ?? ""),
    shortDescription: String(r.shortDescription ?? ""),
    description: String(r.description ?? ""),
    price: fallbackPrice,
    compareAtPrice: fallbackCompareAtPrice,
    stockQuantity: hasVariants ? totalVariantStock : Number(r.stockQuantity) || 0,
    sku: String(r.sku ?? ""),
    isActive: (r.isActive as boolean) ?? true,
    isFeatured: (r.isFeatured as boolean) ?? false,
    categoryId: Number(r.categoryId),
    categoryName: String((r.category as { name?: string } | undefined)?.name ?? ""),
    ratingAverage: parseFloat(String(r.ratingAverage)) || 0,
    reviewCount: Number(r.reviewCount) || 0,
    score: Number(r.score) || 0,
    highlights: (r.highlights as ProductDetail["highlights"]) || [],
    imageUrl:
      (primaryImage?.imageUrl as string | undefined) ||
      (r.imageUrl as string | undefined) ||
      "",
    images: (r.images as ProductDetail["images"]) || [],
    reviews: (r.reviews as ProductDetail["reviews"]) || [],
    options,
    variants,
    hasVariants,
    weight: parseFloat(String(r.weight ?? 0)) || 0,
    attributes,
  };

  product.price = hasVariants
    ? resolveProductListingPrice(product)
    : fallbackPrice;

  return product;
}
