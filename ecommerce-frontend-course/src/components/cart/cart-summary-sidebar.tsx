import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatMoney } from "@/lib/locale/locale";
import type { Locale } from "@/i18n/config";
import type { CartItemDisplay } from "./cart-item-row";

interface CartSummarySidebarProps {
  cartItems: CartItemDisplay[];
  selectedItems: Set<number>;
  locale: Locale;
  labels: {
    summary: string; selectedCount: string; totalQuantity: string;
    totalPrice: string; checkout: (count: number) => string; continueShopping: string;
  };
}

export function CartSummarySidebar({ cartItems, selectedItems, locale, labels }: CartSummarySidebarProps) {
  const selectedQty = Array.from(selectedItems).reduce((sum, id) => {
    const item = cartItems.find(i => i.id === id);
    return sum + (item?.quantity ?? 0);
  }, 0);
  const totalPrice = Array.from(selectedItems).reduce((sum, id) => {
    const item = cartItems.find(i => i.id === id);
    return sum + (item ? item.price * item.quantity : 0);
  }, 0);

  return (
    <Card className="lg:sticky lg:top-6">
      <CardContent className="p-6">
        <h2 className="text-xl font-bold text-foreground mb-4">{labels.summary}</h2>
        <div className="space-y-3 mb-4">
          <div className="flex justify-between text-muted-foreground">
            <span>{labels.selectedCount}</span>
            <span className="font-medium">{selectedItems.size}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>{labels.totalQuantity}</span>
            <span className="font-medium">{selectedQty}</span>
          </div>
        </div>
        <Separator className="mb-4" />
        <div className="flex justify-between items-center mb-6">
          <span className="text-lg font-semibold text-foreground">{labels.totalPrice}</span>
          <span className="text-xl sm:text-2xl font-bold text-primary break-all">{formatMoney(totalPrice, locale)}</span>
        </div>
        <Link href="/product/payment" className="block">
          <Button className="w-full h-12 text-lg" size="lg" disabled={selectedItems.size === 0}>
            {labels.checkout(selectedItems.size)}
          </Button>
        </Link>
        <Link href="/product/catalog" className="block mt-4">
          <Button variant="outline" className="w-full">{labels.continueShopping}</Button>
        </Link>
      </CardContent>
    </Card>
  );
}
