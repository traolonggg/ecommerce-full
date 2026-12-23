import { cacheLife, cacheTag } from "next/cache";
import { sanitizeProductDescriptionHtml } from "@/lib/product/sanitize-product-description";
import { ProductDetailTabs } from "./product-detail-tabs";
import { ProductSpecsCard } from "./product-specs-card";
import type { Locale } from "@/i18n/config";
import type { ProductDetail } from "@/types/api.types";

type ProductStaticContentLabels = {
  tabDescription: string;
  tabReviews: string;
  tabShipping: string;
  noDescription: string;
  reviewsComingSoon: string;
  shippingInfo: string;
  shippingInfoDesc: string;
  returnsInfo: string;
  returnsInfoDesc: string;
  specs: string;
  sku: string;
  category: string;
  stock: string;
  status: string;
  active: string;
  inactive: string;
};

interface Props {
  product: ProductDetail;
  locale: Locale;
  labels: ProductStaticContentLabels;
}

export async function ProductStaticContent({ product, locale, labels }: Props) {
  "use cache";
  cacheLife("hours");
  cacheTag("product");
  cacheTag(`product-${product.id}`);
  cacheTag(`product-${product.id}-${locale}`);

  const descriptionHtml = await sanitizeProductDescriptionHtml(
    product.description?.trim() || product.shortDescription?.trim() || "",
  );
  const sortedAttrs = product.attributes?.length
    ? [...product.attributes].sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0) || a.id - b.id,
      )
    : [];

  return (
    <>
      <ProductDetailTabs
        productId={product.id}
        descriptionHtml={descriptionHtml}
        reviewCount={product.reviewCount}
        labels={{
          tabDescription: labels.tabDescription,
          tabReviews: labels.tabReviews,
          tabShipping: labels.tabShipping,
          noDescription: labels.noDescription,
          reviewsComingSoon: labels.reviewsComingSoon,
          shippingInfo: labels.shippingInfo,
          shippingInfoDesc: labels.shippingInfoDesc,
          returnsInfo: labels.returnsInfo,
          returnsInfoDesc: labels.returnsInfoDesc,
        }}
      />
      <ProductSpecsCard
        attributes={sortedAttrs}
        sku={product.sku}
        categoryName={product.categoryName}
        stock={product.stockQuantity}
        isActive={product.isActive}
        labels={{
          specs: labels.specs,
          sku: labels.sku,
          category: labels.category,
          stock: labels.stock,
          status: labels.status,
          active: labels.active,
          inactive: labels.inactive,
        }}
      />
    </>
  );
}
