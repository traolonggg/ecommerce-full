"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useMemo, useCallback } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
import {
  buildCatalogQueryString,
  parseCatalogSearchParamsFromEntries,
} from "@/lib/product/catalog-search-params";
import type { Category } from "@/types/api.types";
import { formatMoney } from "@/lib/locale/locale";
import type { Locale } from "@/i18n/config";

type Props = {
  categories: Category[];
};

export function CatalogActiveFilters({ categories }: Props) {
  const t = useTranslations("productCatalog");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = useMemo(
    () => parseCatalogSearchParamsFromEntries(searchParams.entries()),
    [searchParams],
  );

  const push = useCallback(
    (next: typeof q) => {
      const qs = buildCatalogQueryString(next);
      router.push(qs ? `/product/catalog?${qs}` : "/product/catalog");
    },
    [router],
  );

  if (!q.categoryId && q.minPrice == null && q.maxPrice == null && !q.query) {
    return null;
  }

  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted-foreground">{t("filter")}:</span>
      {q.query != null && q.query !== "" && (
        <Badge
          variant="secondary"
          className="flex cursor-pointer items-center gap-1 rounded-lg"
          onClick={() => push({ ...q, page: 1, query: undefined })}
        >
          {`${t("search")}: "${q.query}"`}
          <span className="inline-flex items-center justify-center">
            <X className="h-3 w-3" />
          </span>
        </Badge>
      )}
      {q.categoryId != null && (
        <Badge
          variant="secondary"
          className="flex cursor-pointer items-center gap-1 rounded-lg"
          onClick={() => push({ ...q, page: 1, categoryId: undefined })}
        >
          {categories.find((c) => c.id === q.categoryId)?.name || t("category")}
          <span className="inline-flex items-center justify-center">
            <X className="h-3 w-3" />
          </span>
        </Badge>
      )}
      {(q.minPrice != null || q.maxPrice != null) && (
        <Badge
          variant="secondary"
          className="flex cursor-pointer items-center gap-1 rounded-lg"
          onClick={() =>
            push({ ...q, page: 1, minPrice: undefined, maxPrice: undefined })
          }
        >
          {t("price")}:{" "}
          {q.minPrice != null
            ? formatMoney(q.minPrice, locale)
            : formatMoney(0, locale)}{" "}
          - {q.maxPrice != null ? formatMoney(q.maxPrice, locale) : t("noMax")}
          <X
            className="h-3 w-3 cursor-pointer"
            onClick={() =>
              push({
                ...q,
                page: 1,
                minPrice: undefined,
                maxPrice: undefined,
              })
            }
          />
        </Badge>
      )}
    </div>
  );
}
