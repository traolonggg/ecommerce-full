import type { OrderItem, ProductImage } from "@/types/api.types";

/** Ảnh dòng đơn: productImage snapshot → ảnh primary trong product.images → imageUrl */
export function resolveOrderLineImageUrl(item: OrderItem): string | undefined {
  if (item.productImage) {
    return item.productImage;
  }

  const images = (
    item.product as { images?: ProductImage[] } | undefined
  )?.images;

  if (images?.length) {
    const primary = images.find((img) => img.isPrimary) ?? images[0];
    if (primary?.imageUrl) {
      return primary.imageUrl;
    }
  }

  return item.product?.imageUrl;
}
