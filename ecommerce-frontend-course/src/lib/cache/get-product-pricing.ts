import { productServerService } from "@/services/product-server.services";
import type { Locale } from "@/i18n/config";
import type { ProductPricing } from "@/types/api.types";

export async function getProductPricing(
  id: number,
  locale: Locale,
): Promise<ProductPricing | null> {
  if (!Number.isFinite(id) || id <= 0) return null;

  try {
    const raw = await productServerService.getProductPricing(id, locale);
    if (
      !raw ||
      typeof raw.price !== "number" ||
      typeof raw.stockQuantity !== "number" ||
      !Array.isArray(raw.variantPricing)
    ) {
      return null;
    }
    return raw;
  } catch {
    return null;
  }
}
