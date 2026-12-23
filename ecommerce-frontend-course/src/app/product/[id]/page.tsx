import Link from "next/link";

export const dynamic = 'force-dynamic';

import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { getTranslations } from "next-intl/server";
import { ProductDetail, ProductStaticContent } from "@/components/product/detail";
import { getProductByIdCached } from "@/lib/cache/get-product-by-id-cached";
import { getProductPricing } from "@/lib/cache/get-product-pricing";
import { getServerLocale } from "@/lib/locale/server-locale";
import { createQueryClient } from "@/lib/query-client";
import { Button } from "@/components/ui/button";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProductDetailPage({ params }: PageProps) {
  const { id } = await params;
  const productId = parseInt(id, 10);
  const tErrors = await getTranslations("errors");
  const tDetail = await getTranslations("productDetail");

  if (Number.isNaN(productId)) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-destructive mb-2">{tErrors("invalidProductId")}</p>
        </div>
      </div>
    );
  }

  const locale = await getServerLocale();
  const queryClient = createQueryClient();

  const [product, pricing] = await Promise.all([
    getProductByIdCached(productId, locale),
    getProductPricing(productId, locale),
  ]);

  if (!product) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-destructive mb-2">{tDetail("loadError")}</p>
          <Button variant="outline" asChild>
            <Link href="/product/catalog">{tDetail("backToList")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const pricingRows = Array.isArray(pricing?.variantPricing)
    ? pricing.variantPricing
    : [];

  const mergedProduct = pricing
    ? {
        ...product,
        price: typeof pricing.price === "number" ? pricing.price : product.price,
        compareAtPrice:
          typeof pricing.compareAtPrice === "number" ||
          pricing.compareAtPrice === null
            ? pricing.compareAtPrice
            : product.compareAtPrice,
        stockQuantity:
          typeof pricing.stockQuantity === "number"
            ? pricing.stockQuantity
            : product.stockQuantity,
        variants: product.variants?.map((v) => {
          const vp = pricingRows.find((p) => p.id === v.id);
          return vp ? { ...v, ...vp } : v;
        }),
      }
    : product;

  queryClient.setQueryData(["product", productId, locale], mergedProduct);

  const staticLabels = {
    tabDescription: tDetail("tabDescription"),
    tabReviews: tDetail("tabReviews", { count: product.reviewCount }),
    tabShipping: tDetail("tabShipping"),
    noDescription: tDetail("noDescription"),
    reviewsComingSoon: tDetail("reviewsComingSoon"),
    shippingInfo: tDetail("shippingInfo"),
    shippingInfoDesc: tDetail("shippingInfoDesc"),
    returnsInfo: tDetail("returnsInfo"),
    returnsInfoDesc: tDetail("returnsInfoDesc"),
    specs: tDetail("specs"),
    sku: tDetail("sku"),
    category: tDetail("category"),
    stock: tDetail("stock"),
    status: tDetail("status"),
    active: tDetail("active"),
    inactive: tDetail("inactive"),
  };

  return (
    <>
      <HydrationBoundary state={dehydrate(queryClient)}>
        <ProductDetail productId={productId} />
      </HydrationBoundary>
      <div className="container mx-auto px-4 pb-10 lg:px-8">
        <ProductStaticContent product={product} locale={locale} labels={staticLabels} />
      </div>
    </>
  );
}
