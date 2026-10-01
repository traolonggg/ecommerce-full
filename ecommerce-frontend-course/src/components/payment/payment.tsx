'use client';

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { usePaymentCheckout } from "@/hooks/use-payment-checkout";
import { PaymentGuestLoginBanner } from "./payment-guest-login-banner";
import { PaymentDeliveryForm } from "./payment-delivery-form";
import { PaymentMethodPicker } from "./payment-method-picker";
import { PaymentQrDisplay } from "./payment-qr-display";
import { PaymentOrderSummary } from "./payment-order-summary";
import { PaymentSuccessDialog } from "./payment-success-dialog";

export function Payment() {
  const t = useTranslations("payment");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const co = usePaymentCheckout();

  return (
    <>
      <div className="page-container">
        <div className="breadcrumb">
          <Link href="/product/catalog" className="breadcrumb-link">{tCommon("productList")}</Link>
          <span>/</span>
          <Link href="/product/shopcart" className="breadcrumb-link">{tCommon("cart")}</Link>
          <span>/</span>
          <span className="text-foreground">{t("breadcrumb")}</span>
        </div>

        <Link href="/product/shopcart">
          <Button variant="ghost" className="mb-6"><ArrowLeft className="h-4 w-4 mr-2" />{tCommon("back")}</Button>
        </Link>

        <div className="mb-6">
          <h1 className="page-title">{t("title")}</h1>
          <p className="text-muted-foreground mt-2">{t("subtitle")}</p>
        </div>

        {(co.isLoadingCart || co.authMeLoading) ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="ml-3 text-muted-foreground">{t("loading")}</span>
          </div>
        ) : !co.cart?.id ? (
          <Card><CardContent className="p-12 text-center">
            <p className="text-muted-foreground mb-4">{t("noOrder")}</p>
            <Link href="/product/catalog"><Button>{t("continueShopping")}</Button></Link>
          </CardContent></Card>
        ) : (
          <div className="detail-grid">
            <div className="detail-main">
              {co.mustLoginWithGoogle && (
                <PaymentGuestLoginBanner
                  googleLoading={co.googleLoading}
                  claimPending={co.claimMutation.isPending}
                  cartId={co.cart.id}
                  onGoogleLogin={() => void co.handleGuestGoogleLogin()}
                  labels={{ title: t("guestLoginTitle"), desc: t("guestLoginDesc"), signInWithGoogle: t("signInWithGoogle") }}
                />
              )}
              <PaymentDeliveryForm
                register={co.register}
                errors={co.errors}
                disabled={co.mustLoginWithGoogle}
                labels={{ title: t("deliveryInfo"), fullName: t("fullName"), fullNamePlaceholder: t("fullNamePlaceholder"), phone: t("phone"), phonePlaceholder: t("phonePlaceholder"), address: t("address"), addressPlaceholder: t("addressPlaceholder"), city: t("city"), cityPlaceholder: t("cityPlaceholder"), district: t("district"), districtPlaceholder: t("districtPlaceholder"), ward: t("ward"), wardPlaceholder: t("wardPlaceholder"), note: t("note"), notePlaceholder: t("notePlaceholder"), required: "*" }}
              />
              <PaymentMethodPicker
                value={co.paymentMethod}
                disabled={co.mustLoginWithGoogle}
                onValueChange={co.handlePaymentMethodChange}
                labels={{ title: t("paymentMethod"), qrPayment: t("qrPayment"), qrPaymentDesc: t("qrPaymentDesc"), payLater: t("payLater"), payLaterDesc: t("payLaterDesc") }}
              />
              {co.paymentMethod === "qr" && co.paymentInfo && (
                <PaymentQrDisplay
                  paymentInfo={co.paymentInfo}
                  isCheckingPayment={co.isCheckingPayment}
                  disabled={co.mustLoginWithGoogle}
                  labels={{ scanQR: t("scanQR"), scanQRHint: t("scanQRHint"), noQR: t("noQR"), bankAccount: t("bankAccount"), accountHolder: t("accountHolder"), bankBin: t("bankBin"), payosCode: t("payosCode"), openPaymentLink: t("openPaymentLink"), checkingPayment: t("checkingPayment") }}
                />
              )}
            </div>
            <div className="detail-sidebar">
              <PaymentOrderSummary
                cart={co.cart}
                couponInput={co.couponInput}
                isCouponBusy={co.isCouponBusy}
                applyCouponPending={co.applyCouponMutation.isPending}
                removeCouponPending={co.removeCouponMutation.isPending}
                isCartEmpty={co.isCartEmpty}
                isSubmitting={co.isSubmitting}
                mustLoginWithGoogle={co.mustLoginWithGoogle}
                subtotal={co.subtotal}
                discountAmount={co.discountAmount}
                shippingFee={co.shippingFee}
                total={co.total}
                totalQuantity={co.totalQuantity}
                formatCurrency={co.formatCurrency}
                onCouponInputChange={co.setCouponInput}
                onApplyCoupon={() => void co.handleApplyCoupon()}
                onRemoveCoupon={() => void co.handleRemoveCoupon()}
                onConfirmOrder={() => void co.handleFormSubmit(co.onSubmit)()}
                labels={{ summary: t("summary"), emptyCart: t("emptyCart"), couponTitle: t("couponTitle"), couponPlaceholder: t("couponPlaceholder"), applyCoupon: t("applyCoupon"), appliedCoupon: t("appliedCoupon"), removeCoupon: t("removeCoupon"), subtotal: t("subtotal"), discountLine: t("discountLine"), shippingFee: t("shippingFee"), quantity: t("quantity"), total: t("total"), confirmOrder: t("confirmOrder"), processing: t("processing") }}
              />
            </div>
          </div>
        )}
      </div>
      <PaymentSuccessDialog
        open={co.showSuccessDialog}
        onOpenChange={co.setShowSuccessDialog}
        onClose={() => { co.setShowSuccessDialog(false); if (co.orderId) router.push(`/product/order-status/${co.orderId}`); }}
        labels={{ successTitle: t("successTitle"), successDesc: t("successDesc"), viewStatus: t("viewStatus") }}
      />
    </>
  );
}
