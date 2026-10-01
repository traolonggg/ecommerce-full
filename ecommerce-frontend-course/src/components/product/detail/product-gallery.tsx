import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { ShoppingCart } from "lucide-react";

interface ProductGalleryProps {
  imageUrl: string;
  productName: string;
  noImageLabel: string;
}

export function ProductGallery({ imageUrl, productName, noImageLabel }: ProductGalleryProps) {
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-4">
          <div className="aspect-square relative overflow-hidden rounded-2xl bg-muted flex items-center justify-center">
            {imageUrl ? (
              <Image src={imageUrl} alt={productName} width={600} height={600} className="object-contain w-full h-full" />
            ) : (
              <div className="text-muted-foreground text-center p-8">
                <ShoppingCart className="h-16 w-16 mx-auto mb-2 opacity-50" />
                <p className="text-sm">{noImageLabel}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      {imageUrl && (
        <div className="flex flex-wrap gap-2">
          <div className="w-20 h-20 border-2 border-primary rounded-xl overflow-hidden bg-muted cursor-pointer">
            <Image src={imageUrl} alt={productName} width={80} height={80} className="object-contain w-full h-full" />
          </div>
        </div>
      )}
    </div>
  );
}
