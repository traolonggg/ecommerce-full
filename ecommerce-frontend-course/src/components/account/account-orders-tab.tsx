"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Loader2, Package } from "lucide-react";
import type { Order } from "@/types/api.types";
import { formatDateTime, formatMoney } from "@/lib/locale/locale";
import type { Locale } from "@/i18n/config";

const ORDER_STATUS_KEYS = ["pending","confirmed","processing","shipping","delivered","completed","cancelled","refunded"] as const;

function getOrderItems(order: Order) { return order.orderItems ?? order.items ?? []; }
function lineItemsSummary(order: Order): string {
  const items = getOrderItems(order);
  if (!items.length) return "—";
  return items.map((i) => `${i.productName ?? `#${i.productId}`} ×${i.quantity}`).join(", ");
}

interface AccountOrdersTabProps {
  orders: Order[];
  page: number;
  totalPages: number;
  isLoading: boolean;
  locale: Locale;
  onPrevPage: () => void;
  onNextPage: () => void;
  labels: {
    title: string; noOrders: string; loading: string;
    orderDate: string; currentStep: string; paymentStatus: string;
    lineItems: string; viewDetail: string; orderItemCount: string;
    pageInfo: (page: number, total: number) => string;
    prevPage: string; nextPage: string;
  };
}

export function AccountOrdersTab({
  orders, page, totalPages, isLoading, locale,
  onPrevPage, onNextPage, labels,
}: AccountOrdersTabProps) {
  const tOrderStatus = useTranslations("orderStatus");
  const t = useTranslations("account");

  const statusLabel = (status: string | undefined) => {
    if (!status) return "—";
    const s = status.toLowerCase();
    if ((ORDER_STATUS_KEYS as readonly string[]).includes(s)) return tOrderStatus(s as (typeof ORDER_STATUS_KEYS)[number]);
    return status;
  };
  const paymentLabel = (ps: string | undefined) => {
    if (ps === "paid") return t("paymentPaid");
    if (ps === "refunded") return t("paymentRefunded");
    return t("paymentUnpaid");
  };
  return (
    <Card>
      <CardHeader><CardTitle>{labels.title}</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="flex items-center gap-2 text-muted-foreground py-8">
            <Loader2 className="h-5 w-5 animate-spin" />{labels.loading}
          </div>
        ) : orders.length === 0 ? (
          <p className="text-muted-foreground text-sm">{labels.noOrders}</p>
        ) : (
          <ul className="space-y-4">
            {orders.map((order) => (
              <li key={order.id} className="rounded-xl border border-border p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Package className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">{order.orderNumber ?? `#${order.id}`}</span>
                    <Badge variant="outline" className="text-xs">
                      {getOrderItems(order).length} {labels.orderItemCount}
                    </Badge>
                  </div>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/product/order-status/${order.id}`}>{labels.viewDetail}</Link>
                  </Button>
                </div>
                <div className="grid gap-2 text-sm sm:grid-cols-2">
                  <div><span className="text-muted-foreground">{labels.orderDate}: </span>{order.createdAt ? formatDateTime(order.createdAt, locale) : "—"}</div>
                  <div><span className="text-muted-foreground">{labels.currentStep}: </span>{statusLabel(order.status)}</div>
                  <div><span className="text-muted-foreground">{labels.paymentStatus}: </span>{paymentLabel(order.paymentStatus)}</div>
                  <div><span className="text-muted-foreground">{labels.lineItems}: </span><span className="text-foreground">{lineItemsSummary(order)}</span></div>
                </div>
                <Separator />
                <div className="text-sm font-medium">
                  {formatMoney(typeof order.totalAmount === "string" ? parseFloat(order.totalAmount) : order.totalAmount ?? 0, locale)}
                </div>
              </li>
            ))}
          </ul>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-4">
            <p className="text-sm text-muted-foreground">{labels.pageInfo(page, totalPages)}</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1 || isLoading} onClick={onPrevPage}>{labels.prevPage}</Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages || isLoading} onClick={onNextPage}>{labels.nextPage}</Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export { ORDER_STATUS_KEYS };
