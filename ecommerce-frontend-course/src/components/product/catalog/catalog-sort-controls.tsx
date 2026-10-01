"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  buildCatalogQueryString,
  parseCatalogSearchParamsFromEntries,
} from "@/lib/product/catalog-search-params";
import type { ProductSearchQuery } from "@/types/api.types";

const SORT_OPTION_KEYS = [
  { value: "relevance", key: "sortRelevance" },
  { value: "price_asc", key: "sortPriceAsc" },
  { value: "price_desc", key: "sortPriceDesc" },
  { value: "rating_desc", key: "sortRating" },
  { value: "name_asc", key: "sortNameAsc" },
  { value: "name_desc", key: "sortNameDesc" },
] as const;

export function CatalogSortControls() {
  const t = useTranslations("productCatalog");
  const router = useRouter();
  const searchParams = useSearchParams();

  const sortBy = useMemo(() => {
    const q = parseCatalogSearchParamsFromEntries(searchParams.entries());
    return q.sortBy || "relevance";
  }, [searchParams]);

  const onSortChange = useCallback(
    (value: string) => {
      const next = parseCatalogSearchParamsFromEntries(searchParams.entries());
      next.page = 1;
      next.sortBy = value as ProductSearchQuery["sortBy"];
      const qs = buildCatalogQueryString(next);
      router.push(qs ? `/product/catalog?${qs}` : "/product/catalog");
    },
    [router, searchParams],
  );

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 w-full sm:w-auto">
      <span className="text-sm text-muted-foreground whitespace-nowrap flex-shrink-0">
        {t("sort")}
      </span>
      <Select value={sortBy} onValueChange={onSortChange}>
        <SelectTrigger className="w-full sm:w-[180px] rounded-xl">
          <SelectValue placeholder={t("sortPlaceholder")} />
        </SelectTrigger>
        <SelectContent>
          {SORT_OPTION_KEYS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {t(option.key)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
