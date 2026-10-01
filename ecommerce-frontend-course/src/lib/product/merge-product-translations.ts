import type { Product, ProductTranslationRow } from "@/types/api.types";

export function mergeProductTranslations(
  products: Product[],
  translations: ProductTranslationRow[],
): Product[] {
  if (!translations.length) return products;
  const byId = new Map(translations.map((t) => [t.productId, t]));
  return products.map((p) => {
    const t = byId.get(p.id);
    if (!t) return p;
    return {
      ...p,
      name: t.name,
      shortDescription: t.shortDescription ?? p.shortDescription,
      description: t.description ?? p.description,
    };
  });
}
