import { getPublicApiV1Base } from "@/lib/api/api-url";

export const landingCacheTags = {
  landing: "landing",
  landingProducts: "landing-products",
  featuredProducts: "featured-products",
  categories: "categories",
  couponsFeatured: "coupons-featured",
} as const;

export interface ProductSearchBody {
  id: number;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  stockQuantity: number;
  sku: string;
  isActive: boolean;
  isFeatured: boolean;
  categoryId: number;
  categoryName: string;
  ratingAverage: number;
  reviewCount: number;
  imageUrl: string;
}

export interface SearchResult {
  products: ProductSearchBody[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  parentId?: number;
  isActive: boolean;
  displayOrder: number;
}

export interface LandingCoupon {
  id: number;
  code: string;
  description: string | null;
  discountType: string;
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  validFrom: string;
  validUntil: string;
}

function apiUrl(path: string): string {
  const base = getPublicApiV1Base().replace(/\/+$/, "");
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
}

async function fetchPublic<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    throw new Error(`API error: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

export async function getFeaturedProducts(limit = 2): Promise<SearchResult> {
  return fetchPublic<SearchResult>(
    apiUrl(`/product/featured?limit=${limit}`),
    {
      next: {
        revalidate: 300,
        tags: [landingCacheTags.landing, landingCacheTags.featuredProducts],
      },
    }
  );
}

export async function getLandingProducts(limit = 8): Promise<SearchResult> {
  return fetchPublic<SearchResult>(
    apiUrl(`/product/landing?limit=${limit}`),
    {
      next: {
        revalidate: 300,
        tags: [landingCacheTags.landing, landingCacheTags.landingProducts],
      },
    }
  );
}

export async function getCategories(): Promise<Category[]> {
  return fetchPublic<Category[]>(apiUrl("/category"), {
    next: {
      revalidate: 600,
      tags: [landingCacheTags.landing, landingCacheTags.categories],
    },
  });
}

export async function getFeaturedCoupons(limit = 6): Promise<LandingCoupon[]> {
  return fetchPublic<LandingCoupon[]>(
    apiUrl(`/coupons/featured?limit=${limit}`),
    {
      next: {
        revalidate: 300,
        tags: [landingCacheTags.landing, landingCacheTags.couponsFeatured],
      },
    }
  );
}
