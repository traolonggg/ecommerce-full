"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations, useLocale } from "next-intl";
import { useInfiniteProducts } from "@/hooks/use-products";
import { parseCatalogSearchParamsFromEntries } from "@/lib/product/catalog-search-params";
import { CatalogSortControls } from "./catalog-sort-controls";
import { CatalogActiveFilters } from "./catalog-active-filters";
import { ProductCard } from "./product-card";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import type { Category, ProductResponse } from "@/types/api.types";
import type { Locale } from "@/i18n/config";

type Props = {
  categories: Category[];
  initialPage: ProductResponse;
  serverFetchError: boolean;
};

export function CatalogInfiniteSection({
  categories,
  initialPage,
  serverFetchError,
}: Props) {
  const t = useTranslations("productCatalog");
  const tCommon = useTranslations("common");
  const tHeader = useTranslations("header");
  const locale = useLocale() as Locale;
  const searchParams = useSearchParams();

  const searchQuery = useMemo(() => {
    const parsed = parseCatalogSearchParamsFromEntries(searchParams.entries());
    return { ...parsed, page: 1, limit: 16 };
  }, [searchParams]);

  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteProducts(searchQuery, {
    initialPage: serverFetchError ? undefined : initialPage,
    enabled: !serverFetchError,
  });

  useEffect(() => {
    const onScroll = () => {
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 1000
      ) {
        if (hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      }
    };
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const products = data?.pages.flatMap((page) => page.products) ?? [];
  const total = data?.pages[0]?.total ?? 0;
  const startIndex = total === 0 ? 0 : 1;
  const endIndex = products.length;

  if (serverFetchError) {
    return (
      <div className="min-w-0 flex-1">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between lg:mb-12">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <span className="text-foreground text-2xl font-bold">—</span>
            <h1 className="text-muted-foreground text-base font-medium sm:text-lg">
              {t("loadProductsError")}
            </h1>
          </div>
          <CatalogSortControls />
        </div>
        <div className="state-center">
          <div className="text-center">
            <p className="text-destructive mb-2">{t("loadError")}</p>
            <Button variant="outline" className="rounded-xl" asChild>
              <Link href="/product/catalog">{tCommon("retry")}</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 flex-1">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between lg:mb-12">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span className="text-foreground text-2xl font-bold">
            {isLoading ? "…" : total}
          </span>
          <div className="bg-border hidden h-0.5 w-32 sm:block" />
          <h1 className="text-muted-foreground text-base font-medium sm:text-lg">
            {isLoading ? (
              t("loading")
            ) : error ? (
              t("loadProductsError")
            ) : (
              t("results", { start: startIndex, end: endIndex, total })
            )}
          </h1>
        </div>
        <CatalogSortControls />
      </div>

      <CatalogActiveFilters categories={categories} />

      {isLoading && (
        <div className="state-center">
          <Loader2 className="text-primary h-8 w-8 animate-spin" />
        </div>
      )}

      {error && !isLoading && (
        <div className="state-center">
          <div className="text-center">
            <p className="text-destructive mb-2">{t("loadError")}</p>
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => window.location.reload()}
            >
              {tCommon("retry")}
            </Button>
          </div>
        </div>
      )}

      {!isLoading && !error && (
        <>
          <div className="grid min-[420px]:grid-cols-2 grid-cols-1 gap-5 md:grid-cols-3 lg:gap-8">
            {products.length === 0 ? (
              <div className="col-span-full py-20 text-center">
                <p className="text-muted-foreground">{t("noProducts")}</p>
              </div>
            ) : (
              products.map((product) => (
                <ProductCard
                  key={product.id}
                  id={product.id}
                  name={product.name}
                  price={product.price}
                  originalPrice={product.compareAtPrice}
                  rating={product.ratingAverage}
                  soldCount={product.reviewCount}
                  imageUrl={product.imageUrl}
                  locale={locale}
                  buyNowLabel={t("buyNow")}
                  favoritesLabel={tHeader("favorites")}
                  noImageLabel={t("noImage")}
                />
              ))
            )}
          </div>
          {isFetchingNextPage && (
            <div className="text-muted-foreground mt-4 flex items-center justify-center py-10">
              <Loader2 className="text-primary mr-2 h-6 w-6 animate-spin" />
              <span>{t("loadingMore")}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
