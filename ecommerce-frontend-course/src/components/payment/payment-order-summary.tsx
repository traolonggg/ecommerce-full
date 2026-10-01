"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tag, Loader2 } from "lucide-react";
import type { Order } from "@/types/api.types";

interface PaymentOrderSummaryProps {
  cart: Order;
  couponInput: string;
  isCouponBusy: boolean;
  applyCouponPending: boolean;
  removeCouponPending: boolean;
  isCartEmpty: boolean;
  isSubmitting: boolean;
  mustLoginWithGoogle: boolean;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  total: number;
  totalQuantity: number;
  formatCurrency: (v: number) => string;
  onCouponInputChange: (v: string) => void;
  onApplyCoupon: () => void;
  onRemoveCoupon: () => void;
  onConfirmOrder: () => void;
  labels: {
    summary: string; emptyCart: string;
    couponTitle: string; couponPlaceholder: string; applyCoupon: string;
    appliedCoupon: string; removeCoupon: string;
    subtotal: string; discountLine: string; shippingFee: string; quantity: string;
    total: string; confirmOrder: string; processing: string;
  };
}

export function PaymentOrderSummary({
  cart, couponInput, isCouponBusy,
  applyCouponPending, removeCouponPending,
  isCartEmpty, isSubmitting, mustLoginWithGoogle,
  subtotal, discountAmount, shippingFee, total, totalQuantity,
  formatCurrency, onCouponInputChange, onApplyCoupon, onRemoveCoupon, onConfirmOrder,
  labels,
}: PaymentOrderSummaryProps) {
  return (
    <Card className={`lg:sticky lg:top-6 ${mustLoginWithGoogle ? "opacity-60" : ""}`}>
      <CardHeader>
        <CardTitle>{labels.summary}</CardTitle>
      </CardHeader>
      <CardContent>
        {isCartEmpty ? (
          <p className="text-sm text-muted-foreground">{labels.emptyCart}</p>
        ) : (
          <>
            <div className="space-y-3 mb-4">
              <p className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                <Tag className="h-4 w-4 text-primary" />
                {labels.couponTitle}
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  placeholder={labels.couponPlaceholder}
                  value={couponInput}
                  onChange={(e) => onCouponInputChange(e.target.value)}
                  disabled={isCouponBusy}
                  className="sm:flex-1"
                />
                <Button type="button" variant="secondary" className="sm:shrink-0" disabled={isCouponBusy} onClick={onApplyCoupon}>
                  {applyCouponPending ? <Loader2 className="h-4 w-4 animate-spin" /> : labels.applyCoupon}
                </Button>
              </div>
              {cart.coupon?.code && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/40 px-3 py-2 text-sm">
                  <span>
                    <span className="text-muted-foreground">{labels.appliedCoupon}: </span>
                    <span className="font-semibold text-foreground">{cart.coupon.code}</span>
                  </span>
                  <Button type="button" variant="ghost" size="sm" className="h-8 text-destructive hover:text-destructive" disabled={isCouponBusy} onClick={onRemoveCoupon}>
                    {removeCouponPending ? <Loader2 className="h-4 w-4 animate-spin" /> : labels.removeCoupon}
                  </Button>
                </div>
              )}
            </div>

            <Separator className="mb-4" />

            <div className="space-y-3 mb-4">
              <div className="flex justify-between text-muted-foreground">
                <span>{labels.subtotal}</span>
                <span className="font-medium">{formatCurrency(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="discount-line">
                  <span>{labels.discountLine}</span>
                  <span className="font-medium">−{formatCurrency(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted-foreground">
                <span>{labels.shippingFee}</span>
                <span className="font-medium">{formatCurrency(shippingFee)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>{labels.quantity}</span>
                <span className="font-medium">{totalQuantity}</span>
              </div>
            </div>

            <Separator className="mb-4" />

            <div className="flex justify-between items-center mb-6">
              <span className="text-lg font-semibold text-foreground">{labels.total}</span>
              <span className="text-xl sm:text-2xl font-bold text-primary break-all">{formatCurrency(total)}</span>
            </div>

            <Button
              className="w-full h-12 text-lg"
              size="lg"
              onClick={onConfirmOrder}
              disabled={isCartEmpty || isSubmitting || mustLoginWithGoogle}
            >
              {isSubmitting ? labels.processing : labels.confirmOrder}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
