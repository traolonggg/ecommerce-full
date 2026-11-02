"use client";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ShoppingCart, Heart, Share2, Check, Truck, Shield, RotateCcw, Loader2 } from "lucide-react";

interface ProductAddToCartProps {
  selectedQuantity: number;
  currentStock: number;
  isAddingToCart: boolean;
  shareCopied: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  onQuantityDecrease: () => void;
  onQuantityIncrease: () => void;
  onAddToCart: () => void;
  onShare: () => void;
  labels: {
    quantity: string;
    addToCart: string;
    adding: string;
    freeShipping: string;
    freeShippingDesc: string;
    securePayment: string;
    securePaymentDesc: string;
    easyReturns: string;
    easyReturnsDesc: string;
    qualityAssured: string;
    qualityAssuredDesc: string;
  };
}

export function ProductAddToCart({
  selectedQuantity,
  currentStock,
  isAddingToCart,
  shareCopied,
  isFavorite = false,
  onToggleFavorite,
  onQuantityDecrease,
  onQuantityIncrease,
  onAddToCart,
  onShare,
  labels,
}: ProductAddToCartProps) {
  return (
    <>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <label className="text-sm font-medium text-foreground">{labels.quantity}</label>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="cursor-pointer"
              onClick={onQuantityDecrease}
              disabled={selectedQuantity <= 1}
            >
              -
            </Button>
            <span className="w-10 sm:w-12 text-center font-medium">{selectedQuantity}</span>
            <Button
              variant="outline"
              size="sm"
              className="cursor-pointer"
              onClick={onQuantityIncrease}
              disabled={currentStock <= 0 || selectedQuantity >= currentStock}
            >
              +
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
          <Button
            className="w-full sm:flex-1 h-12 text-lg"
            size="lg"
            onClick={onAddToCart}
            disabled={isAddingToCart || currentStock === 0}
          >
            {isAddingToCart ? (
              <>
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                {labels.adding}
              </>
            ) : (
              <>
                <ShoppingCart className="h-5 w-5 mr-2" />
                {labels.addToCart}
              </>
            )}
          </Button>
          <div className="flex gap-3 sm:gap-4">
            <Button
              variant="outline"
              size="lg"
              className={`flex-1 h-12 px-4 sm:flex-none sm:px-6 transition-colors ${
                isFavorite
                  ? 'bg-rose-50 border-rose-200 text-rose-500 hover:bg-rose-100 hover:text-rose-600 dark:bg-rose-950/40 dark:border-rose-800'
                  : ''
              }`}
              onClick={onToggleFavorite}
              title={isFavorite ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
            >
              <Heart
                className={`h-5 w-5 transition-transform ${
                  isFavorite ? 'fill-rose-500 text-rose-500 scale-110' : ''
                }`}
              />
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="flex-1 h-12 px-4 sm:flex-none sm:px-6"
              onClick={onShare}
            >
              {shareCopied ? (
                <Check className="h-5 w-5 text-success" />
              ) : (
                <Share2 className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>
      </div>

      <Separator />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          { icon: Truck, label: labels.freeShipping, desc: labels.freeShippingDesc },
          { icon: Shield, label: labels.securePayment, desc: labels.securePaymentDesc },
          { icon: RotateCcw, label: labels.easyReturns, desc: labels.easyReturnsDesc },
          { icon: Check, label: labels.qualityAssured, desc: labels.qualityAssuredDesc },
        ].map(({ icon: Icon, label, desc }) => (
          <div key={label} className="flex items-center gap-3">
            <Icon className="h-5 w-5 text-primary" />
            <div>
              <p className="font-medium text-sm">{label}</p>
              <p className="text-xs text-muted-foreground">{desc}</p>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
