import type { ProductSearchQuery } from "@/types/api.types";

const SORT_VALUES: ProductSearchQuery["sortBy"][] = [
  "relevance",
  "price_asc",
  "price_desc",
  "rating_desc",
  "name_asc",
  "name_desc",
  "created_desc",
];

function first(sp: Record<string, string | string[] | undefined>, key: string) {
  const v = sp[key];
  return Array.isArray(v) ? v[0] : v;
}

export function parseCatalogSearchParams(
  sp: Record<string, string | string[] | undefined>,
): ProductSearchQuery {
  const q = first(sp, "q")?.trim() || undefined;

  const catRaw = first(sp, "categoryId");
  let categoryId: number | undefined;
  if (catRaw) {
    const n = parseInt(catRaw, 10);
    if (!Number.isNaN(n)) categoryId = n;
  }

  const minRaw = first(sp, "minPrice");
  let minPrice: number | undefined;
  if (minRaw) {
    const n = parseInt(minRaw, 10);
    if (!Number.isNaN(n)) minPrice = n;
  }

  const maxRaw = first(sp, "maxPrice");
  let maxPrice: number | undefined;
  if (maxRaw) {
    const n = parseInt(maxRaw, 10);
    if (!Number.isNaN(n)) maxPrice = n;
  }

  const sortRaw = first(sp, "sortBy") as ProductSearchQuery["sortBy"] | undefined;
  const sortBy =
    sortRaw && SORT_VALUES.includes(sortRaw) ? sortRaw : "relevance";

  return {
    query: q,
    page: 1,
    limit: 16,
    categoryId,
    minPrice,
    maxPrice,
    sortBy,
  };
}

export function parseCatalogSearchParamsFromEntries(
  entries: Iterable<[string, string]>,
): ProductSearchQuery {
  const o: Record<string, string | string[] | undefined> = {};
  for (const [k, v] of entries) {
    o[k] = v;
  }
  return parseCatalogSearchParams(o);
}

export function buildCatalogQueryString(q: ProductSearchQuery): string {
  const p = new URLSearchParams();
  if (q.query) p.set("q", q.query);
  if (q.categoryId != null) p.set("categoryId", String(q.categoryId));
  if (q.minPrice != null) p.set("minPrice", String(q.minPrice));
  if (q.maxPrice != null) p.set("maxPrice", String(q.maxPrice));
  if (q.sortBy && q.sortBy !== "relevance") p.set("sortBy", q.sortBy);
  return p.toString();
}
