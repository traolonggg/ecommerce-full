"use client";

import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Trash2, ShoppingCart } from "lucide-react";
import { formatMoney } from "@/lib/locale/locale";
import type { Locale } from "@/i18n/config";

export interface CartItemDisplay {
  id: number;
  productId: number;
  variantId?: number | null;
  variantTitle?: string | null;
  name: string;
  price: number;
  compareAtPrice: number;
  quantity: number;
  imageUrl?: string;
  sku: string;
}

interface CartItemRowProps {
  item: CartItemDisplay;
  isSelected: boolean;
  locale: Locale;
  onToggleSelect: (id: number) => void;
  onQuantityChange: (id: number, qty: number) => void;
  onDeleteClick: (id: number) => void;
  labels: {
    sku: string; quantity: string; subtotal: string;
    discountBadge: (percent: number) => string;
  };
}

export function CartItemRow({
  item, isSelected, locale,
  onToggleSelect, onQuantityChange, onDeleteClick, labels,
}: CartItemRowProps) {
  const discountPct = item.compareAtPrice > item.price
    ? Math.round(((item.compareAtPrice - item.price) / item.compareAtPrice) * 100)
    : 0;

  return (
    <div className="flex flex-col sm:flex-row gap-4">
      <div className="flex items-start pt-1">
        <Checkbox
          checked={isSelected}
          onCheckedChange={() => onToggleSelect(item.id)}
          className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
        />
      </div>

      <div className="w-20 h-20 sm:w-24 sm:h-24 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
        {item.imageUrl ? (
          <Image src={item.imageUrl} alt={item.name} width={96} height={96} className="object-contain w-full h-full" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
            <ShoppingCart className="h-8 w-8" />
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-foreground mb-2 line-clamp-2">{item.name}</h3>
        <p className="text-sm text-muted-foreground mb-2 break-all">{labels.sku}: {item.sku}</p>
        {item.variantTitle && (
          <p className="text-sm text-muted-foreground mb-2 break-all">{item.variantTitle}</p>
        )}

        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="text-lg font-bold text-foreground">{formatMoney(item.price, locale)}</span>
          {item.compareAtPrice > item.price && (
            <>
              <span className="text-sm text-muted-foreground line-through">{formatMoney(item.compareAtPrice, locale)}</span>
              <Badge className="bg-destructive text-destructive-foreground text-xs">
                {labels.discountBadge(discountPct)}
              </Badge>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-end gap-3 sm:gap-4">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-foreground">{labels.quantity}</label>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => onQuantityChange(item.id, item.quantity - 1)} disabled={item.quantity <= 1}>-</Button>
              <span className="w-10 sm:w-12 text-center font-medium">{item.quantity}</span>
              <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => onQuantityChange(item.id, item.quantity + 1)}>+</Button>
            </div>
          </div>
          <div className="sm:ml-auto">
            <p className="text-sm text-muted-foreground">{labels.subtotal}</p>
            <p className="text-lg font-bold text-primary break-all">{formatMoney(item.price * item.quantity, locale)}</p>
          </div>
        </div>
      </div>

      <div className="flex justify-end sm:justify-start">
        <Button variant="ghost" size="icon" onClick={() => onDeleteClick(item.id)} className="text-destructive hover:text-destructive/90 hover:bg-destructive/10">
          <Trash2 className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
