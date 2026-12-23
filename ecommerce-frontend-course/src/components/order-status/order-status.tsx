'use client';

import { useMemo, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Package, Truck, CheckCircle2, Clock, ArrowLeft, Loader2, Ban } from "lucide-react";
import Link from "next/link";
import { useOrderDetailed, useCancelOrder } from "@/hooks/use-orders";
import { parseMoney } from "@/lib/product/product-price";
import { resolveOrderLineImageUrl } from "@/lib/product/order-line-image";
import type { Locale } from "@/i18n/config";
import { OrderTimeline, type OrderStatusStep } from "./order-timeline";
import { OrderItemsCard } from "./order-items-card";
import { OrderDeliveryCard } from "./order-delivery-card";
import { OrderSummaryCard } from "./order-summary-card";

type OrderStatus = "pending" | "confirmed" | "processing" | "shipping" | "delivered" | "cancelled";

const ORDER_STATUS_MAP: Record<string, OrderStatus> = {
  pending: "pending", confirmed: "confirmed", processing: "processing",
  shipping: "shipping", delivered: "delivered", cancelled: "cancelled",
};

// Khớp VALID_TRANSITIONS ở backend (order-state-machine.ts): chỉ các trạng
// thái này mới được phép chuyển sang CANCELLED.
const CANCELLABLE_STATUSES: OrderStatus[] = ["pending", "confirmed", "processing", "shipping"];

function getStatusBadgeVariant(status: OrderStatus): string {
  const map: Record<OrderStatus, string> = {
    pending:    "bg-status-pending text-warning-foreground",
    confirmed:  "bg-status-confirmed text-primary-foreground",
    processing: "bg-status-processing text-primary-foreground",
    shipping:   "bg-status-shipping text-primary-foreground",
    delivered:  "bg-status-delivered text-success-foreground",
    cancelled:  "bg-status-cancelled text-destructive-foreground",
  };
  return map[status] ?? "bg-muted text-muted-foreground";
}

interface OrderStatusProps { orderId: string; }

export function OrderStatus({ orderId }: OrderStatusProps) {
  const t = useTranslations("orderStatus");
  const tCommon = useTranslations("common");
  const locale = useLocale() as Locale;
  const router = useRouter();

  const { data: response, isLoading, error } = useOrderDetailed(orderId);
  const cancelMutation = useCancelOrder();
  const [showCancelDialog, setShowCancelDialog] = useState(false);

  const steps: OrderStatusStep[] = useMemo(() => [
    { id: "pending", label: t("pending"), description: t("pendingDesc"), icon: <Clock className="h-5 w-5" /> },
    { id: "confirmed", label: t("confirmed"), description: t("confirmedDesc"), icon: <CheckCircle2 className="h-5 w-5" /> },
    { id: "processing", label: t("processing"), description: t("processingDesc"), icon: <Package className="h-5 w-5" /> },
    { id: "shipping", label: t("shipping"), description: t("shippingDesc"), icon: <Truck className="h-5 w-5" /> },
    { id: "delivered", label: t("delivered"), description: t("deliveredDesc"), icon: <CheckCircle2 className="h-5 w-5" /> },
  ], [t]);

  const orderData = useMemo(() => {
    if (!response) return null;
    const { order, products, workflow } = response;
    const status: OrderStatus = ORDER_STATUS_MAP[order.status?.toLowerCase() ?? ""] ?? "pending";
    return {
      id: order.id?.toString() || orderId,
      status,
      orderDate: order.createdAt || new Date().toISOString(),
      deliveryDate: order.deliveredAt || undefined,
      items: (Array.isArray(products) ? products : []).map((item) => ({
        id: item.id,
        name: item.productName || item.product?.name || t("product"),
        price: parseMoney(item.price),
        quantity: item.quantity,
        imageUrl: resolveOrderLineImageUrl(item),
        sku: item.productSku || item.product?.sku || "",
      })),
      total: parseMoney(order.totalAmount),
      subtotal: parseMoney(order.subtotal),
      discountAmount: parseMoney(order.discountAmount),
      shippingFee: parseMoney(order.shippingFee),
      deliveryInfo: { fullName: order.customerName || "", phone: order.customerPhone || "", address: order.shippingAddress || "" },
      workflow,
    };
  }, [response, orderId, t]);

  const currentStepIndex = useMemo(() => {
    if (!orderData) return 0;
    return steps.findIndex(s => s.id === orderData.status);
  }, [orderData, steps]);

  const canCancel = Boolean(orderData && CANCELLABLE_STATUSES.includes(orderData.status));

  const handleCancelOrder = async () => {
    if (!orderData) return;
    try {
      await cancelMutation.mutateAsync(parseInt(orderData.id, 10));
      toast.success(t("cancelSuccess"));
      setShowCancelDialog(false);
    } catch (err) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(typeof msg === "string" ? msg : t("cancelError"));
    }
  };

  if (isLoading) {
    return (
      <div className="state-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">{t("loading")}</p>
        </div>
      </div>
    );
  }

  if (error || !orderData) {
    const errMsg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
    return (
      <div className="page-container">
        <Card><CardContent className="p-12 text-center">
          <p className="text-destructive mb-4">{typeof errMsg === "string" ? errMsg : t("notFound")}</p>
          <Link href="/product/catalog"><Button>{t("backHome")}</Button></Link>
        </CardContent></Card>
      </div>
    );
  }

  return (
    <div className="page-container">
        <div className="breadcrumb">
          <Link href="/product/catalog" className="breadcrumb-link">{tCommon("productList")}</Link>
          <span>/</span>
          <span className="text-foreground">{t("breadcrumb")}</span>
        </div>

        <Button variant="ghost" className="mb-6" onClick={() => router.push("/product/account?tab=orders")}>
          <ArrowLeft className="h-4 w-4 mr-2" />{tCommon("back")}
        </Button>

        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="page-title-lg">{t("title")}</h1>
            <p className="text-muted-foreground mt-2">{t("orderId")} <span className="font-semibold">{orderData.id}</span></p>
          </div>
          <div className="flex items-center gap-3">
            <Badge className={`${getStatusBadgeVariant(orderData.status)} text-lg px-4 py-2`}>
              {steps.find(s => s.id === orderData.status)?.label}
            </Badge>
            {canCancel && (
              <Button
                variant="outline"
                className="text-destructive border-destructive hover:bg-destructive/10"
                onClick={() => setShowCancelDialog(true)}
              >
                <Ban className="h-4 w-4 mr-2" />
                {t("cancelOrder")}
              </Button>
            )}
          </div>
        </div>

        <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("cancelOrderConfirmTitle")}</AlertDialogTitle>
              <AlertDialogDescription>{t("cancelOrderConfirmDesc")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={cancelMutation.isPending}>{tCommon("cancel")}</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => { e.preventDefault(); void handleCancelOrder(); }}
                disabled={cancelMutation.isPending}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {cancelMutation.isPending ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" />{t("cancelling")}</>
                ) : (
                  t("cancelOrder")
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <div className="detail-grid">
          <div className="detail-main">
            <OrderTimeline
              steps={steps}
              currentStepIndex={currentStepIndex}
              deliveryDate={orderData.deliveryDate}
              locale={locale}
              labels={{ title: t("timeline"), current: t("current"), expectedDelivery: t("expectedDelivery") }}
            />
            <OrderItemsCard
              items={orderData.items}
              locale={locale}
              labels={{ title: t("orderItems"), sku: tCommon("sku"), quantity: t("quantity") }}
            />
          </div>
          <div className="detail-sidebar">
            <OrderDeliveryCard
              fullName={orderData.deliveryInfo.fullName}
              phone={orderData.deliveryInfo.phone}
              address={orderData.deliveryInfo.address}
              labels={{ title: t("deliveryInfo"), recipient: t("recipient"), phone: t("phone"), address: t("address") }}
            />
            <OrderSummaryCard
              subtotal={orderData.subtotal}
              shippingFee={orderData.shippingFee}
              discountAmount={orderData.discountAmount}
              total={orderData.total}
              orderDate={orderData.orderDate}
              deliveryDate={orderData.deliveryDate}
              locale={locale}
              labels={{ title: t("summary"), subtotal: t("subtotal"), shippingFee: t("shippingFee"), discount: t("discount"), total: t("total"), orderDate: t("orderDate"), expectedDeliveryShort: t("expectedDeliveryShort") }}
            />
          </div>
        </div>
      </div>
  );
}
