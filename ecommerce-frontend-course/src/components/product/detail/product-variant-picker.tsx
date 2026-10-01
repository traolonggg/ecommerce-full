"use client";

import { Button } from "@/components/ui/button";
import {
  isOptionValueAvailable,
  optionSwatchHex,
  pickVariantAfterOptionChange,
  selectedOptionValueId,
} from "@/lib/product/variant-picker";
import type { ProductDetail, ProductOption, ProductVariant } from "@/types/api.types";

interface ProductVariantPickerProps {
  product: ProductDetail;
  selectedVariant: ProductVariant | null;
  sortedOptions: ProductOption[];
  variantSelectionLabel: string;
  onVariantChange: (variantId: number) => void;
  selectVariantLabel: string;
}

export function ProductVariantPicker({
  product,
  selectedVariant,
  sortedOptions,
  variantSelectionLabel,
  onVariantChange,
  selectVariantLabel,
}: ProductVariantPickerProps) {
  if (!product.hasVariants || !product.variants?.length) return null;

  return (
    <div className="space-y-6">
      <h3 className="font-semibold text-foreground">{selectVariantLabel}</h3>
      {sortedOptions.length > 0 ? (
        <div className="flex flex-col gap-6">
          {sortedOptions.map((opt) => {
            const values = [...(opt.values || [])].sort(
              (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0),
            );
            const useSwatch =
              (opt.type || "").toLowerCase() === "color" ||
              values.some((v) => optionSwatchHex(v.metadata));

            return (
              <div key={opt.id}>
                <span className="text-xs text-muted-foreground block mb-2">{opt.name}</span>
                <div className="flex flex-wrap gap-2">
                  {values.map((val) => {
                    const selected = selectedOptionValueId(selectedVariant, opt.id) === val.id;
                    const available = isOptionValueAvailable(
                      product.variants,
                      opt.id,
                      val.id,
                      selectedVariant,
                    );
                    const hex = optionSwatchHex(val.metadata);

                    if (useSwatch && hex) {
                      return (
                        <button
                          key={val.id}
                          type="button"
                          title={val.label}
                          disabled={!available}
                          onClick={() => {
                            const next = pickVariantAfterOptionChange(
                              product.variants,
                              opt.id,
                              val.id,
                              selectedVariant,
                            );
                            if (next) onVariantChange(next.id);
                          }}
                          className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 transition-all shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${
                            selected
                              ? "border-primary ring-2 ring-primary/30"
                              : "border-border hover:border-primary/60"
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      );
                    }

                    return (
                      <Button
                        key={val.id}
                        type="button"
                        variant={selected ? "default" : "outline"}
                        disabled={!available}
                        onClick={() => {
                          const next = pickVariantAfterOptionChange(
                            product.variants,
                            opt.id,
                            val.id,
                            selectedVariant,
                          );
                          if (next) onVariantChange(next.id);
                        }}
                        className="h-auto px-3 py-1.5 text-xs sm:text-sm font-medium"
                      >
                        {val.label || val.value}
                      </Button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {product.variants.map((variant) => {
            const selected = selectedVariant?.id === variant.id;
            const variantLabel = (variant.optionValues || [])
              .map((item) => item.optionValue?.label || item.optionValue?.value || "")
              .filter(Boolean)
              .join(" - ");
            return (
              <Button
                key={variant.id}
                type="button"
                variant={selected ? "default" : "outline"}
                disabled={!variant.isActive || variant.stockQuantity <= 0}
                onClick={() => onVariantChange(variant.id)}
                className="h-auto py-2"
              >
                <span className="text-xs sm:text-sm">{variantLabel || variant.sku}</span>
              </Button>
            );
          })}
        </div>
      )}
      {variantSelectionLabel && (
        <p className="text-sm text-muted-foreground">{variantSelectionLabel}</p>
      )}
    </div>
  );
}
