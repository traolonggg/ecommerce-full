"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { SlidersHorizontal } from "lucide-react";
import { FilterSidebar } from "./filter-sidebar";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  buildCatalogQueryString,
  parseCatalogSearchParamsFromEntries,
} from "@/lib/product/catalog-search-params";
import type { Category } from "@/types/api.types";

type Props = {
  categories: Category[];
};

export function CatalogFilterSidebarClient({ categories }: Props) {
  const t = useTranslations("productCatalog");
  const router = useRouter();
  const searchParams = useSearchParams();
  const [sheetOpen, setSheetOpen] = useState(false);

  const onFilterChange = useCallback(
    (filters: {
      categoryId?: number;
      minPrice?: number;
      maxPrice?: number;
    }) => {
      const next = parseCatalogSearchParamsFromEntries(searchParams.entries());
      next.page = 1;
      next.categoryId = filters.categoryId;
      next.minPrice = filters.minPrice;
      next.maxPrice = filters.maxPrice;
      const qs = buildCatalogQueryString(next);
      setSheetOpen(false);
      router.push(qs ? `/product/catalog?${qs}` : "/product/catalog");
    },
    [router, searchParams],
  );

  const q = parseCatalogSearchParamsFromEntries(searchParams.entries());

  return (
    <>
      <div className="lg:hidden">
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="sm" className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4" />
              {t("filter")}
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="overflow-y-auto p-0">
            <SheetHeader className="p-4 pb-2">
              <SheetTitle>{t("filter")}</SheetTitle>
            </SheetHeader>
            <div className="p-4">
              <FilterSidebar
                categories={categories}
                selectedCategoryId={q.categoryId}
                minPrice={q.minPrice}
                maxPrice={q.maxPrice}
                onFilterChange={onFilterChange}
                className="w-full rounded-none border-0 p-0 bg-transparent shadow-none"
              />
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <div className="hidden lg:block shrink-0">
        <FilterSidebar
          categories={categories}
          selectedCategoryId={q.categoryId}
          minPrice={q.minPrice}
          maxPrice={q.maxPrice}
          onFilterChange={onFilterChange}
        />
      </div>
    </>
  );
}
