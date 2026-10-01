import { cacheLife, cacheTag } from "next/cache";
import { productServerService } from "@/services/product-server.services";
import type { Locale } from "@/i18n/config";
import type { ProductDetail } from "@/types/api.types";

export async function getProductByIdCached(
  id: number,
  locale: Locale,
): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("product");
  cacheTag(`product-${id}`);
  cacheTag(`product-${id}-${locale}`);

  if (!Number.isFinite(id) || id <= 0) {
    return null;
  }

  try {
    return await productServerService.getProductById(id, locale, { skipAuth: true });
  } catch {
    return null;
  }
}
