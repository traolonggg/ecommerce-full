import { Header } from "@/components/landing/header";
import { HeroSection } from "@/components/landing/hero-section";
import { CategorySection } from "@/components/landing/category-section";
import { ProductGrid } from "@/components/landing/product-grid";
import { CouponPromoSection } from "@/components/landing/coupon-promo-section";
import { FeaturesSection } from "@/components/landing/features-section";
import { PromoBanners } from "@/components/landing/promo-banners";
import { BrandLogos } from "@/components/landing/brand-logos";
import { PopularProducts } from "@/components/landing/popular-products";
import { SaleBanner } from "@/components/landing/sale-banner";
import { Footer } from "@/components/landing/footer";
import {
  getFeaturedProducts,
  getLandingProducts,
  getCategories,
  getFeaturedCoupons,
  type LandingCoupon,
  type SearchResult,
} from "@/lib/api";
import { MOCK_LANDING_COUPONS } from "@/lib/mock-coupons";

export const revalidate = 60;

export default async function Home() {
  let landingProducts: SearchResult = {
    products: [],
    total: 0,
    page: 1,
    limit: 8,
    totalPages: 0,
  };
  let featuredProducts: SearchResult = {
    products: [],
    total: 0,
    page: 1,
    limit: 2,
    totalPages: 0,
  };
  let categories: { id: number; name: string; slug: string }[] = [];
  let coupons: LandingCoupon[] = MOCK_LANDING_COUPONS;

  try {
    const [landingRes, featuredRes, categoriesRes] = await Promise.all([
      getLandingProducts(8),
      getFeaturedProducts(2),
      getCategories(),
    ]);
    landingProducts = landingRes;
    featuredProducts = featuredRes;
    categories = categoriesRes.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
    }));
  } catch (err) {
    console.error("Failed to load landing data:", err);
  }

  try {
    const couponsRes = await getFeaturedCoupons(6);
    if (Array.isArray(couponsRes) && couponsRes.length > 0) {
      coupons = couponsRes;
    }
  } catch (e) {
    console.warn("Featured coupons: using mock fallback", e);
  }

  return (
    <main className="min-h-screen bg-background">
      <Header />
      <HeroSection />
      <CategorySection categories={categories} />
      <ProductGrid products={landingProducts.products} />
      <CouponPromoSection coupons={coupons} />
      <FeaturesSection />
      <PromoBanners />
      <BrandLogos />
      <PopularProducts products={featuredProducts.products} />
      <SaleBanner />
      <Footer />
    </main>
  );
}
