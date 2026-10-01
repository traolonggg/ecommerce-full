/** URL gốc của ecommerce-frontend (đặt NEXT_PUBLIC_SHOP_URL khi build/deploy). */
const DEFAULT_SHOP_URL = "http://localhost:3000"

export function getShopUrl(): string {
    return (process.env.NEXT_PUBLIC_SHOP_URL || DEFAULT_SHOP_URL).replace(
        /\/$/,
        "",
    )
}

/** Trang chi tiết sản phẩm trên shop (Next app dùng dynamic segment [id]). */
export function getShopProductUrl(productId: number): string {
    return `${getShopUrl()}/product/${productId}`
}

/** Danh mục; thêm categoryId để frontend lọc theo URL. */
export function getShopCatalogUrl(categoryId?: number): string {
    const base = `${getShopUrl()}/product/catalog`
    if (categoryId == null) return base
    return `${base}?categoryId=${categoryId}`
}
