'use client';

import { useState } from "react";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { ShoppingCart } from "lucide-react";
import type { ProductImage } from "@/types/api.types";

interface ProductGalleryProps {
  imageUrl: string;
  productName: string;
  noImageLabel: string;
  images?: ProductImage[];
}

export function ProductGallery({ imageUrl, productName, noImageLabel, images }: ProductGalleryProps) {
  // Xây dựng danh sách ảnh: ưu tiên mảng images[], fallback về imageUrl đơn
  const allImages: string[] = (() => {
    if (images && images.length > 0) {
      const sorted = [...images].sort((a, b) => a.displayOrder - b.displayOrder);
      return sorted.map((img) => img.imageUrl).filter(Boolean);
    }
    return imageUrl ? [imageUrl] : [];
  })();

  const [activeIndex, setActiveIndex] = useState(0);
  const activeUrl = allImages[activeIndex] || imageUrl;

  return (
    <div className="space-y-3">
      {/* Ảnh chính */}
      <Card>
        <CardContent className="p-4">
          <div className="aspect-square relative overflow-hidden rounded-2xl bg-muted flex items-center justify-center">
            {activeUrl ? (
              <Image
                src={activeUrl}
                alt={productName}
                width={600}
                height={600}
                className="object-contain w-full h-full transition-opacity duration-200"
                unoptimized
              />
            ) : (
              <div className="text-muted-foreground text-center p-8">
                <ShoppingCart className="h-16 w-16 mx-auto mb-2 opacity-50" />
                <p className="text-sm">{noImageLabel}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Thumbnails */}
      {allImages.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {allImages.map((url, idx) => (
            <button
              key={idx}
              onClick={() => setActiveIndex(idx)}
              className={`w-20 h-20 rounded-xl overflow-hidden bg-muted border-2 transition-colors ${
                idx === activeIndex
                  ? "border-primary"
                  : "border-border hover:border-primary/50"
              }`}
            >
              <Image
                src={url}
                alt={`${productName} ${idx + 1}`}
                width={80}
                height={80}
                className="object-cover w-full h-full"
                unoptimized
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
