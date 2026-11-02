'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Heart, Trash2 } from 'lucide-react';
import { useWishlist } from '@/hooks/use-wishlist';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatMoney } from '@/lib/locale/locale';
import type { Locale } from '@/i18n/config';

interface AccountWishlistTabProps {
  locale: Locale;
}

export function AccountWishlistTab({ locale }: AccountWishlistTabProps) {
  const { wishlist, isLoading, removeFromWishlist } = useWishlist();

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground text-sm">
          Đang tải danh sách yêu thích...
        </CardContent>
      </Card>
    );
  }

  if (wishlist.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Sản phẩm yêu thích</CardTitle>
          <CardDescription>Các mặt hàng bạn đã đánh dấu quan tâm</CardDescription>
        </CardHeader>
        <CardContent className="py-12 text-center space-y-3">
          <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center text-muted-foreground mx-auto">
            <Heart className="h-6 w-6" />
          </div>
          <p className="text-muted-foreground text-sm">
            Bạn chưa lưu sản phẩm nào vào danh sách yêu thích.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link href="/product/catalog">Khám phá sản phẩm ngay</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sản phẩm yêu thích ({wishlist.length})</CardTitle>
        <CardDescription>Danh sách các mặt hàng bạn quan tâm</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="divide-y divide-border">
          {wishlist.map((item) => {
            const product = item.product;
            if (!product) return null;
            const primaryImage =
              product.images?.find((img) => img.isPrimary)?.imageUrl ||
              product.imageUrl;

            return (
              <div
                key={item.id}
                className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <div className="relative h-16 w-16 rounded-lg bg-muted overflow-hidden shrink-0 border border-border">
                    {primaryImage ? (
                      <Image
                        src={primaryImage}
                        alt={product.name}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="h-full flex items-center justify-center text-[10px] text-muted-foreground">
                        No image
                      </div>
                    )}
                  </div>
                  <div>
                    <Link
                      href={`/product/${product.id}`}
                      className="font-semibold text-foreground text-sm hover:text-primary transition-colors line-clamp-1"
                    >
                      {product.name}
                    </Link>
                    <p className="font-bold text-primary text-sm mt-1">
                      {formatMoney(product.price, locale)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <Button asChild size="sm" variant="outline" className="text-xs">
                    <Link href={`/product/${product.id}`}>Xem chi tiết</Link>
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    title="Xoá khỏi yêu thích"
                    onClick={() => removeFromWishlist(item.productId)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

