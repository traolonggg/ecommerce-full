'use client';

import { Button } from "@/components/ui/button";
import { Star, Heart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { formatMoney } from "@/lib/locale/locale";
import type { Locale } from "@/i18n/config";
import { useWishlist } from "@/hooks/use-wishlist";

interface ProductCardProps {
  id: number;
  name: string;
  price: number;
  originalPrice?: number;
  rating: number;
  soldCount: number;
  imageUrl?: string;
  locale: Locale;
  buyNowLabel: string;
  favoritesLabel: string;
  noImageLabel: string;
}

export function ProductCard({
  id,
  name,
  price,
  originalPrice,
  rating,
  imageUrl,
  locale,
  buyNowLabel,
  favoritesLabel,
  noImageLabel,
}: ProductCardProps) {
  const { isInWishlist, toggleWishlist, isToggling } = useWishlist();
  const isFavorite = isInWishlist(id);

  return (
    <div className="h-full group">
      <div className="bg-card rounded-2xl overflow-hidden border border-border/50 h-full flex flex-col">
        <Link href={`/product/${id}`} className="block aspect-square overflow-hidden">
          <div className="relative w-full h-full bg-muted transition-transform duration-300 ease-out group-hover:scale-105">
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt={name}
                fill
                className="object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-sm">
                {noImageLabel}
              </div>
            )}
          </div>
        </Link>

        <div className="p-4 flex flex-col flex-1">
          <div className="flex items-center gap-1 mb-1">
            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400 shrink-0" />
            <span className="text-sm text-muted-foreground">{rating ?? 0}</span>
          </div>
          <Link href={`/product/${id}`}>
            <h3 className="font-medium text-foreground text-base lg:text-lg mb-2 line-clamp-2 hover:text-primary transition-colors">
              {name}
            </h3>
          </Link>
          <div className="mb-3">
            {originalPrice && originalPrice > price && (
              <span className="text-sm line-through text-muted-foreground block">
                {formatMoney(originalPrice, locale)}
              </span>
            )}
            <span className="font-bold text-primary text-lg">
              {formatMoney(price, locale)}
            </span>
          </div>
          <div className="flex gap-2 mt-auto">
            <Link href={`/product/${id}`} className="flex-1">
              <Button size="sm" className="w-full rounded-xl text-sm lg:text-base h-10 lg:h-11">
                {buyNowLabel}
              </Button>
            </Link>
            <Button
              size="icon"
              variant="outline"
              className={`rounded-xl h-10 w-10 lg:h-11 lg:w-11 shrink-0 transition-colors ${
                isFavorite
                  ? 'bg-rose-50 border-rose-200 text-rose-500 hover:bg-rose-100 hover:text-rose-600 dark:bg-rose-950/40 dark:border-rose-800'
                  : ''
              }`}
              aria-label={favoritesLabel}
              disabled={isToggling}
              onClick={(e) => {
                e.preventDefault();
                toggleWishlist(id);
              }}
            >
              <Heart
                className={`w-4 h-4 transition-transform ${
                  isFavorite ? 'fill-rose-500 text-rose-500 scale-110' : ''
                }`}
              />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
