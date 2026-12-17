'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Heart, Trash2, Loader2 } from 'lucide-react';
import { useWishlist } from '@/hooks/use-wishlist';
import { useAuthSession } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useLocale } from 'next-intl';
import { formatMoney } from '@/lib/locale/locale';
import type { Locale } from '@/i18n/config';

export default function WishlistPage() {
  const { wishlist, isLoading, removeFromWishlist } = useWishlist();
  const { data: session, isLoading: isAuthLoading } = useAuthSession();
  const locale = useLocale() as Locale;

  if (isLoading || isAuthLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!session?.isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-md text-center space-y-4">
        <div className="h-16 w-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
          <Heart className="h-8 w-8" />
        </div>
        <h2 className="text-2xl font-bold">Danh sách yêu thích</h2>
        <p className="text-muted-foreground text-sm">
          Vui lòng đăng nhập để lưu trữ và quản lý các sản phẩm bạn quan tâm.
        </p>
        <div className="pt-2">
          <Button asChild className="w-full">
            <Link href="/auth/signin">Đăng nhập ngay</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-5xl px-4 lg:px-8 py-6">
      <h1 className="text-2xl font-bold tracking-tight text-foreground">
        Sản phẩm yêu thích
      </h1>

      {wishlist.length === 0 ? (
        <div className="min-h-[65vh] flex flex-col items-center pt-16 text-center gap-4">
          <p className="text-muted-foreground">
            Bạn chưa có sản phẩm yêu thích nào.
          </p>
          <Button variant="outline" asChild>
            <Link href="/product/catalog">Khám phá sản phẩm</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {wishlist.map((item) => {
            const product = item.product;
            if (!product) return null;
            const primaryImage =
              product.images?.find((img) => img.isPrimary)?.imageUrl ||
              product.imageUrl;

            return (
              <Card
                key={item.id}
                className="overflow-hidden group hover:shadow-md transition-shadow flex flex-col h-full"
              >
                <div className="relative aspect-square bg-muted overflow-hidden">
                  {primaryImage ? (
                    <Image
                      src={primaryImage}
                      alt={product.name}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                      Không có ảnh
                    </div>
                  )}
                  <button
                    onClick={() => removeFromWishlist(item.productId)}
                    className="absolute top-3 right-3 h-8 w-8 rounded-full bg-background/80 backdrop-blur text-muted-foreground hover:text-destructive flex items-center justify-center shadow-sm transition-colors"
                    title="Xoá khỏi yêu thích"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <CardContent className="p-4 flex flex-col flex-1 justify-between gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">
                      {product.categoryName || 'Sản phẩm'}
                    </p>
                    <Link href={`/product/${product.id}`}>
                      <h3 className="font-semibold text-foreground text-sm line-clamp-2 hover:text-primary transition-colors">
                        {product.name}
                      </h3>
                    </Link>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-baseline gap-2">
                      <span className="font-bold text-primary text-lg">
                        {formatMoney(product.price, locale)}
                      </span>
                      {product.compareAtPrice > product.price && (
                        <span className="text-xs text-muted-foreground line-through">
                          {formatMoney(product.compareAtPrice, locale)}
                        </span>
                      )}
                    </div>

                    <Button asChild className="w-full text-xs h-9">
                      <Link href={`/product/${product.id}`}>Xem sản phẩm</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
