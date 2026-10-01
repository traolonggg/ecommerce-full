import { Suspense } from "react";
import { productServerService } from "@/services/product-server.services";
import { getCategoriesCached } from "@/lib/cache/get-categories-cached";
import {
  buildCatalogQueryString,
  parseCatalogSearchParams,
} from "@/lib/product/catalog-search-params";
import {
  CatalogCategoriesServer,
  CatalogInfiniteSection,
} from "@/components/product/catalog";
import { getServerLocale } from "@/lib/locale/server-locale";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ProductCatalogPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const locale = await getServerLocale();
  const query = parseCatalogSearchParams(sp);
  const listQuery = { ...query, page: 1, limit: 16 };
  const sectionKey =
    `${buildCatalogQueryString(query) || "catalog-default"}-${locale}`;

  const categories = await getCategoriesCached(locale);

  let fetchError = false;
  let searchResult: Awaited<
    ReturnType<typeof productServerService.searchProducts>
  > | null = null;
  try {
    searchResult = await productServerService.searchProducts(listQuery, locale);
  } catch {
    fetchError = true;
    searchResult = {
      products: [],
      total: 0,
      page: 1,
      limit: 16,
    };
  }

  return (
    <section className="bg-background py-12 lg:py-16">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex flex-col gap-8 lg:flex-row">
            <Suspense fallback={null}>
              <CatalogCategoriesServer categories={categories} locale={locale} />
            </Suspense>

            <Suspense
              fallback={
                <div className="bg-muted/30 min-h-[320px] min-w-0 flex-1 animate-pulse rounded-xl" />
              }
            >
              <CatalogInfiniteSection
                key={sectionKey}
                categories={categories}
                initialPage={searchResult!}
                serverFetchError={fetchError}
              />
            </Suspense>
          </div>
        </div>
    </section>
  );
}
