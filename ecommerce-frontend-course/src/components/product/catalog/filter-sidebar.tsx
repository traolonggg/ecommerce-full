"use client";

import { useState, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import type { Category } from "@/types/api.types";
import { formatMoney } from "@/lib/locale/locale";
import type { Locale } from "@/i18n/config";

interface FilterSidebarProps {
  categories: Category[];
  selectedCategoryId?: number;
  minPrice?: number;
  maxPrice?: number;
  onFilterChange: (filters: { categoryId?: number; minPrice?: number; maxPrice?: number }) => void;
  className?: string;
}

export function FilterSidebar({
  categories,
  selectedCategoryId,
  minPrice,
  maxPrice,
  onFilterChange,
  className,
}: FilterSidebarProps) {
  const t = useTranslations("filterSidebar");
  const locale = useLocale() as Locale;
  const [priceRange, setPriceRange] = useState<[number, number]>([
    minPrice || 0,
    maxPrice || 100000000
  ]);

  const MIN_PRICE = 0;
  const MAX_PRICE = 100000000;

  useEffect(() => {
    if (minPrice !== undefined || maxPrice !== undefined) {
      /* eslint-disable-next-line react-hooks/set-state-in-effect */
      setPriceRange([
        minPrice || MIN_PRICE,
        maxPrice || MAX_PRICE
      ]);
    }
  }, [minPrice, maxPrice]);

  const handleCategoryChange = (categoryId: number, checked: boolean) => {
    if (checked) {
      onFilterChange({ categoryId, minPrice, maxPrice });
    } else {
      onFilterChange({ categoryId: undefined, minPrice, maxPrice });
    }
  };

  const handlePriceRangeChange = (values: number[]) => {
    const [min, max] = values as [number, number];
    setPriceRange([min, max]);
  };

  const handlePriceRangeCommit = (values: number[]) => {
    const [min, max] = values as [number, number];
    onFilterChange({ categoryId: selectedCategoryId, minPrice: min, maxPrice: max });
  };

  const formatPrice = (price: number) => formatMoney(price, locale);

  return (
    <div className={cn("w-72 bg-card rounded-2xl border border-border p-6 space-y-6", className)}>
      <h2 className="section-title">{t("title")}</h2>

      {/* Categories */}
      <Card className="border-border rounded-xl">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-foreground">{t("categories")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {categories.length > 0 ? (
            categories.map((category) => (
              <div key={category.id} className="flex items-center space-x-2">
                <Checkbox
                  id={`category-${category.id}`}
                  checked={selectedCategoryId === category.id}
                  onCheckedChange={(checked) => handleCategoryChange(category.id, checked as boolean)}
                />
                <Label
                  htmlFor={`category-${category.id}`}
                  className="cursor-pointer text-foreground"
                >
                  {category.name}
                </Label>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">{t("noCategories")}</p>
          )}
        </CardContent>
      </Card>

      {/* Price Range */}
      <Card className="border-border rounded-xl">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-foreground">{t("priceRange")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="font-semibold text-sm text-primary">
                {formatPrice(priceRange[0])}
              </div>
              <span className="text-muted-foreground">-</span>
              <div className="font-semibold text-sm text-primary">
                {formatPrice(priceRange[1])}
              </div>
            </div>
            <Slider
              value={priceRange}
              onValueChange={handlePriceRangeChange}
              onValueCommit={handlePriceRangeCommit}
              max={MAX_PRICE}
              min={MIN_PRICE}
              step={1000000}
              className="w-full"
            />
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{t("min")}: {formatPrice(MIN_PRICE)}</span>
              <span className="flex-1"></span>
              <span>{t("max")}: {formatPrice(MAX_PRICE)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
