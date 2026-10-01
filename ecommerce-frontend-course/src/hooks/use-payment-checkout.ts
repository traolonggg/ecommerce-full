import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations, useLocale } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  useCart,
  useApplyCoupon,
  useRemoveCoupon,
  useUpdateOrder,
} from "@/hooks/use-orders";
import { useCreatePayment, usePaymentStatus } from "@/hooks/use-payments";
import { useAuthMe, useGoogleSignIn } from "@/hooks/use-auth";
import { orderService } from "@/services/order.services";
import type { Payment as PaymentEntity } from "@/types/api.types";
import { parseMoney } from "@/lib/product/product-price";
import { formatMoney } from "@/lib/locale/locale";
import type { Locale } from "@/i18n/config";
import type { PaymentFormData } from "@/components/payment/payment-delivery-form";

export type PaymentMethod = "qr" | "paylater";

const extractApiError = (e: unknown) =>
  (e as { response?: { data?: { message?: string } } })?.response?.data
    ?.message;

export function usePaymentCheckout() {
  const t = useTranslations("payment");
  const locale = useLocale() as Locale;
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: authMe, isLoading: authMeLoading } = useAuthMe();
  const { signInWithGoogle, isLoading: googleLoading } = useGoogleSignIn();
  const { data: cart, isLoading: isLoadingCart } = useCart();
  const createPaymentMutation = useCreatePayment();
  const applyCouponMutation = useApplyCoupon();
  const removeCouponMutation = useRemoveCoupon();
  const updateOrderMutation = useUpdateOrder();

  const claimMutation = useMutation({
    mutationFn: (orderId: number) => orderService.claimGuestOrder(orderId),
    onSuccess: () => {
      if (typeof window !== "undefined")
        sessionStorage.removeItem("ecommerce_claim_order_id");
      void queryClient.invalidateQueries({ queryKey: ["cart"] });
      void queryClient.invalidateQueries({ queryKey: ["orders"] });
      void queryClient.invalidateQueries({ queryKey: ["auth", "session"] });
      toast.success(t("claimOrderSuccess"));
    },
    onError: (error: unknown) => {
      const msg = extractApiError(error);
      toast.error(typeof msg === "string" ? msg : t("claimOrderError"));
    },
  });

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("qr");
  const [paymentId, setPaymentId] = useState<number | null>(null);
  const [paymentInfo, setPaymentInfo] = useState<PaymentEntity | null>(null);
  const [isCheckingPayment, setIsCheckingPayment] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [orderId, setOrderId] = useState<number | null>(null);
  const [couponInput, setCouponInput] = useState("");

  const paymentSchema = useMemo(
    () =>
      z.object({
        fullName: z.string().trim().min(2, t("validNameTooShort")),
        phone: z
          .string()
          .trim()
          .transform((v) => v.replace(/\s/g, ""))
          .refine((v) => /^(0|\+84)\d{9}$/.test(v), {
            message: t("validPhoneInvalid"),
          }),
        address: z.string().trim().min(5, t("validAddressTooShort")),
        city: z.string().trim().min(1, t("validRequired")),
        district: z.string().trim().min(1, t("validRequired")),
        ward: z.string().trim().min(1, t("validRequired")),
        note: z.string().optional(),
      }),
    [t],
  );

  const {
    register,
    handleSubmit: handleFormSubmit,
    formState: { errors },
  } = useForm<PaymentFormData>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      fullName: "",
      phone: "",
      address: "",
      city: "",
      district: "",
      ward: "",
      note: "",
    },
  });

  const cartItems = useMemo(
    () => cart?.orderItems || cart?.items || [],
    [cart?.orderItems, cart?.items],
  );
  const computedSubtotal = useMemo(
    () =>
      cartItems.reduce(
        (s, i) => s + parseMoney(i.price) * (i.quantity || 0),
        0,
      ),
    [cartItems],
  );
  const subtotal = useMemo(() => {
    const f = parseMoney(cart?.subtotal);
    return f > 0 ? f : computedSubtotal;
  }, [cart?.subtotal, computedSubtotal]);
  const shippingFee = parseMoney(cart?.shippingFee);
  const discountAmount = parseMoney(cart?.discountAmount);
  const total =
    parseMoney(cart?.totalAmount) > 0
      ? parseMoney(cart?.totalAmount)
      : Math.max(0, subtotal - discountAmount + shippingFee);
  const totalQuantity = cartItems.reduce((s, i) => s + (i.quantity || 0), 0);
  const formatCurrency = (value: number) => formatMoney(value, locale);

  useEffect(() => {
    if (!isLoadingCart && cart !== undefined)
      void queryClient.invalidateQueries({ queryKey: ["auth", "session"] });
  }, [isLoadingCart, cart, queryClient]);

  const claimAttemptRef = useRef(false);
  const { mutate: triggerClaim } = claimMutation;
  useEffect(() => {
    if (!authMe?.isAuthenticated || authMe.isGuest || claimAttemptRef.current)
      return;
    const raw =
      typeof window !== "undefined"
        ? sessionStorage.getItem("ecommerce_claim_order_id")
        : null;
    if (!raw) return;
    const oid = parseInt(raw, 10);
    if (!Number.isFinite(oid)) return;
    claimAttemptRef.current = true;
    triggerClaim(oid, {
      onSettled: () => {
        claimAttemptRef.current = false;
      },
    });
  }, [
    authMe?.isAuthenticated,
    authMe?.isGuest,
    authMe?.user?.id,
    triggerClaim,
  ]);

  const mustLoginWithGoogle =
    authMe?.isAuthenticated === true && authMe.isGuest === true;

  const { data: paymentStatusData } = usePaymentStatus(paymentId, {
    enabled: isCheckingPayment && Boolean(paymentId),
    refetchInterval: isCheckingPayment ? 2000 : false,
  });

  useEffect(() => {
    if (!paymentStatusData || !isCheckingPayment) return;
    const s = paymentStatusData.payosMetadata?.status?.toUpperCase();
    const isPaid =
      paymentStatusData.status === "completed" ||
      s === "PAID" ||
      s === "COMPLETED" ||
      s === "SUCCESS";
    if (!isPaid) return;
    /* eslint-disable react-hooks/set-state-in-effect */
    setIsCheckingPayment(false);
    setOrderId(paymentStatusData.orderId ?? cart?.id ?? null);
    setShowSuccessDialog(true);
    queryClient.setQueryData(["cart"], null);
  }, [paymentStatusData, isCheckingPayment, cart?.id, queryClient]);

  const handlePaymentMethodChange = (v: PaymentMethod) => {
    setPaymentMethod(v);
    setPaymentInfo(null);
    setPaymentId(null);
    setIsCheckingPayment(false);
  };

  const handleApplyCoupon = async () => {
    const code = couponInput.trim();
    if (!code) {
      toast.error(t("toastCouponEmpty"));
      return;
    }
    if (!cart?.id) {
      toast.error(t("toastNoOrder"));
      return;
    }
    try {
      await applyCouponMutation.mutateAsync({ orderId: cart.id, code });
      setCouponInput("");
      toast.success(t("toastCouponApplied"));
    } catch (error: unknown) {
      const msg = extractApiError(error);
      toast.error(typeof msg === "string" ? msg : t("toastCouponError"));
    }
  };

  const handleRemoveCoupon = async () => {
    if (!cart?.id) return;
    try {
      await removeCouponMutation.mutateAsync(cart.id);
      toast.success(t("toastCouponRemoved"));
    } catch {
      toast.error(t("toastCouponError"));
    }
  };

  const handleGuestGoogleLogin = async () => {
    if (!cart?.id) {
      toast.error(t("toastNoOrder"));
      return;
    }
    sessionStorage.setItem("ecommerce_claim_order_id", String(cart.id));
    await signInWithGoogle("/product/payment");
  };

  const onSubmit = async (data: PaymentFormData) => {
    if (
      isCheckingPayment ||
      createPaymentMutation.isPending ||
      updateOrderMutation.isPending ||
      mustLoginWithGoogle ||
      claimMutation.isPending
    )
      return;
    if (!cart?.id) {
      toast.error(t("toastNoOrder"));
      return;
    }
    if (paymentMethod === "qr") {
      try {
        const res = await createPaymentMutation.mutateAsync({
          orderId: cart.id,
          paymentMethod: "bank_transfer",
          customerName: data.fullName,
          customerPhone: data.phone,
          shippingAddress: data.address,
          billingAddress: data.address,
          customerNote: data.note,
        });
        setPaymentId(res.id);
        setPaymentInfo(res);
        setIsCheckingPayment(true);
        toast.success(t("toastPaymentCreated"));
      } catch (error: unknown) {
        toast.error(
          typeof extractApiError(error) === "string"
            ? (extractApiError(error) as string)
            : t("toastPaymentError"),
        );
      }
    } else {
      const addr = [data.address, data.ward, data.district, data.city]
        .map((s) => s.trim())
        .filter(Boolean)
        .join(", ");
      try {
        await updateOrderMutation.mutateAsync({
          id: cart.id,
          data: {
            customerName: data.fullName.trim(),
            customerPhone: data.phone.trim(),
            shippingAddress: addr,
            billingAddress: addr,
            customerNote: data.note?.trim() || undefined,
          },
        });
        orderService.markOrderAsPlaced(cart.id);
        queryClient.setQueryData(["cart"], null);
        router.push(`/product/order-status/${cart.id}`);
      } catch (error: unknown) {
        toast.error(
          typeof extractApiError(error) === "string"
            ? (extractApiError(error) as string)
            : t("toastPaymentError"),
        );
      }
    }
  };

  const isCartEmpty = !cartItems.length;
  const isSubmitting =
    createPaymentMutation.isPending ||
    updateOrderMutation.isPending ||
    claimMutation.isPending ||
    googleLoading ||
    (paymentMethod === "qr" && isCheckingPayment);
  const isCouponBusy =
    applyCouponMutation.isPending || removeCouponMutation.isPending;

  return {
    authMeLoading,
    googleLoading,
    cart,
    isLoadingCart,
    mustLoginWithGoogle,
    register,
    errors,
    handleFormSubmit,
    paymentMethod,
    paymentInfo,
    isCheckingPayment,
    couponInput,
    setCouponInput,
    isCouponBusy,
    applyCouponMutation,
    removeCouponMutation,
    isCartEmpty,
    isSubmitting,
    subtotal,
    discountAmount,
    shippingFee,
    total,
    totalQuantity,
    formatCurrency,
    claimMutation,
    showSuccessDialog,
    setShowSuccessDialog,
    orderId,
    handleGuestGoogleLogin,
    handlePaymentMethodChange,
    handleApplyCoupon,
    handleRemoveCoupon,
    onSubmit,
  };
}
