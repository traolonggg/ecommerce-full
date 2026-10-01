import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatDate, formatMoney } from "@/lib/locale/locale";
import type { Locale } from "@/i18n/config";

interface OrderSummaryCardProps {
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  total: number;
  orderDate: string;
  deliveryDate?: string;
  locale: Locale;
  labels: {
    title: string; subtotal: string; shippingFee: string; discount: string;
    total: string; orderDate: string; expectedDeliveryShort: string;
  };
}

export function OrderSummaryCard({
  subtotal, shippingFee, discountAmount, total,
  orderDate, deliveryDate, locale, labels,
}: OrderSummaryCardProps) {
  return (
    <Card>
      <CardHeader><CardTitle>{labels.title}</CardTitle></CardHeader>
      <CardContent>
        <div className="space-y-3 mb-4">
          <div className="flex justify-between text-muted-foreground">
            <span>{labels.subtotal}</span>
            <span className="font-medium">{formatMoney(subtotal, locale)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>{labels.shippingFee}</span>
            <span className="font-medium">{formatMoney(shippingFee, locale)}</span>
          </div>
          {discountAmount > 0 && (
            <div className="discount-line">
              <span>{labels.discount}</span>
              <span className="font-medium">-{formatMoney(discountAmount, locale)}</span>
            </div>
          )}
        </div>
        <Separator className="mb-4" />
        <div className="flex justify-between items-center mb-4">
          <span className="text-lg font-semibold text-foreground">{labels.total}</span>
          <span className="text-2xl font-bold text-primary">{formatMoney(total, locale)}</span>
        </div>
        <div className="text-sm text-muted-foreground">
          <p>{labels.orderDate} {formatDate(orderDate, locale)}</p>
          {deliveryDate && (
            <p className="mt-1">{labels.expectedDeliveryShort} {formatDate(deliveryDate, locale)}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
