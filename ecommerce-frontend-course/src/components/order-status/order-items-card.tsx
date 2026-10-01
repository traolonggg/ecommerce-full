import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package } from "lucide-react";
import { formatMoney } from "@/lib/locale/locale";
import type { Locale } from "@/i18n/config";

interface OrderLineItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  sku: string;
}

interface OrderItemsCardProps {
  items: OrderLineItem[];
  locale: Locale;
  labels: { title: string; sku: string; quantity: string };
}

export function OrderItemsCard({ items, locale, labels }: OrderItemsCardProps) {
  return (
    <Card>
      <CardHeader><CardTitle>{labels.title}</CardTitle></CardHeader>
      <CardContent>
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item.id} className="flex gap-4 pb-4 border-b last:border-0">
              <div className="w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
                {item.imageUrl ? (
                  <Image src={item.imageUrl} alt={item.name} width={80} height={80} className="object-contain w-full h-full" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    <Package className="h-8 w-8" />
                  </div>
                )}
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground mb-1">{item.name}</h3>
                <p className="text-sm text-muted-foreground mb-2">{labels.sku}: {item.sku}</p>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{labels.quantity} {item.quantity}</span>
                  <span className="font-semibold text-primary">{formatMoney(item.price * item.quantity, locale)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
