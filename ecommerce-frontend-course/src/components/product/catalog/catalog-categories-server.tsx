import { cacheLife, cacheTag } from "next/cache";
import { CatalogFilterSidebarClient } from "./catalog-filter-sidebar-client";
import type { Locale } from "@/i18n/config";
import type { Category } from "@/types/api.types";

interface Props {
  categories: Category[];
  locale: Locale;
}

export async function CatalogCategoriesServer({ categories, locale }: Props) {
  "use cache";
  cacheLife("hours");
  cacheTag("categories");
  cacheTag(`categories-${locale}`);

  return <CatalogFilterSidebarClient categories={categories} />;
}
