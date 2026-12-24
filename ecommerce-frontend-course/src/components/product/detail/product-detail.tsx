'use client';

import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Star, Loader2 } from "lucide-react";
import { useProduct } from "@/hooks/use-products";
import { useAddToCart } from "@/hooks/use-add-to-cart";
import { useProductVariant } from "@/hooks/use-product-variant";
import { useWishlist } from "@/hooks/use-wishlist";
import { toast } from "sonner";
import Link from "next/link";
import { formatMoney } from "@/lib/locale/locale";
import type { Locale } from "@/i18n/config";
import { ProductVariantPicker } from "./product-variant-picker";
import { ProductAddToCart } from "./product-add-to-cart";
import { ProductGallery } from "./product-gallery";

interface ProductDetailProps { productId: number; }

export function ProductDetail({ productId }: ProductDetailProps) {
  const t = useTranslations("productDetail");
  const tCommon = useTranslations("common");
  const locale = useLocale() as Locale;
  const { data: product, isLoading, error } = useProduct(productId);

  const { selectedVariant, sortedVariantOptions, displayImageUrl, variantSelectionLabel, setSelectedVariantId, selectedQuantity, setSelectedQuantity, currentStock, currentPrice, currentCompareAtPrice } = useProductVariant(product);
  const { isAddingToCart, handleAddToCart } = useAddToCart(product, selectedVariant, selectedQuantity);
  const { isInWishlist, toggleWishlist } = useWishlist();

  const [shareCopied, setShareCopied] = useState(false);
  const handleShare = async () => {
    if (shareCopied) return;
    await navigator.clipboard.writeText(window.location.href);
    setShareCopied(true);
    toast.success(t("linkCopied"));
    setTimeout(() => setShareCopied(false), 2000);
  };

  if (isLoading) return (
    <div className="state-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
  );

  if (error || !product) return (
    <div className="state-center">
      <div className="text-center">
        <p className="text-destructive mb-2">{t("loadError")}</p>
        <Link href="/product/catalog"><Button variant="outline">{t("backToList")}</Button></Link>
      </div>
    </div>
  );

  const discountPct = currentCompareAtPrice > currentPrice ? Math.round(((currentCompareAtPrice - currentPrice) / currentCompareAtPrice) * 100) : 0;

  return (
    <div className="container mx-auto px-4 lg:px-8 py-6">
        <div className="breadcrumb">
          <Link href="/product/catalog" className="breadcrumb-link">{tCommon("productList")}</Link>
          <span>/</span>
          <span className="text-foreground">{product.name}</span>
        </div>
        <Link href="/product/catalog"><Button variant="ghost" className="mb-6">← {tCommon("back")}</Button></Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          <ProductGallery imageUrl={displayImageUrl} productName={product.name} noImageLabel={t("noImage")} images={product.images} />

          <div className="space-y-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-4">{product.name}</h1>
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-yellow-400 fill-yellow-400" />
                  <span className="font-semibold text-lg">{product.ratingAverage}</span>
                  <span className="text-muted-foreground">({product.reviewCount} {t("reviews")})</span>
                </div>
                <Separator orientation="vertical" className="h-6 hidden sm:inline-block" />
                <div className="text-muted-foreground"><span className="font-medium">{currentStock}</span> {t("inStock")}</div>
              </div>
            </div>
            <Separator />
            <div className="space-y-2">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-3xl sm:text-4xl font-bold text-primary">{formatMoney(currentPrice, locale)}</span>
                {currentCompareAtPrice > currentPrice && (
                  <>
                    <span className="text-xl sm:text-2xl text-muted-foreground line-through">{formatMoney(currentCompareAtPrice, locale)}</span>
                    <Badge className="bg-destructive text-destructive-foreground">{t("discountBadge", { percent: discountPct })}</Badge>
                  </>
                )}
              </div>
              {product.shortDescription && <p className="text-muted-foreground">{product.shortDescription}</p>}
            </div>
            <ProductVariantPicker product={product} selectedVariant={selectedVariant} sortedOptions={sortedVariantOptions} variantSelectionLabel={variantSelectionLabel} onVariantChange={setSelectedVariantId} selectVariantLabel={t("selectVariant")} />
            {product.hasVariants && (product.variants?.length ?? 0) > 0 && <Separator />}
            {product.highlights && product.highlights.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-semibold text-foreground">{t("highlights")}</h3>
                <ul className="space-y-2">
                  {product.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="h-5 w-5 text-success mt-0.5 flex-shrink-0">✓</span>
                      <span className="text-muted-foreground">{h.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <Separator />
            <ProductAddToCart
              selectedQuantity={selectedQuantity}
              currentStock={currentStock}
              isAddingToCart={isAddingToCart}
              shareCopied={shareCopied}
              isFavorite={isInWishlist(productId)}
              onToggleFavorite={() => toggleWishlist(productId)}
              onQuantityDecrease={() => setSelectedQuantity(Math.max(1, selectedQuantity - 1))}
              onQuantityIncrease={() => setSelectedQuantity(Math.min(currentStock, selectedQuantity + 1))}
              onAddToCart={handleAddToCart}
              onShare={() => void handleShare()}
              labels={{ quantity: t("quantity"), addToCart: t("addToCart"), adding: t("adding"), freeShipping: t("freeShipping"), freeShippingDesc: t("freeShippingDesc"), securePayment: t("securePayment"), securePaymentDesc: t("securePaymentDesc"), easyReturns: t("easyReturns"), easyReturnsDesc: t("easyReturnsDesc"), qualityAssured: t("qualityAssured"), qualityAssuredDesc: t("qualityAssuredDesc") }}
            />
          </div>
        </div>

      </div>
  );
}
