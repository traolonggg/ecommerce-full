import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useCart, useCreateOrder, useAddOrderItem } from "@/hooks/use-orders";
import { orderService } from "@/services/order.services";
import type { ProductDetail, ProductVariant } from "@/types/api.types";

export function useAddToCart(
  product: ProductDetail | undefined | null,
  selectedVariant: ProductVariant | null,
  selectedQuantity: number,
) {
  const t = useTranslations("productDetail");
  const { refetch: refetchCart } = useCart();
  const createOrderMutation = useCreateOrder();
  const addOrderItemMutation = useAddOrderItem();
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  const handleAddToCart = async () => {
    if (!product) return;
    if (product.hasVariants && !selectedVariant) { toast.error(t("toastSelectVariant")); return; }
    setIsAddingToCart(true);
    try {
      const latestCart = (await refetchCart()).data;
      if (latestCart?.id) {
        try {
          await addOrderItemMutation.mutateAsync({ orderId: latestCart.id, data: { productId: product.id, variantId: selectedVariant?.id, quantity: selectedQuantity } });
          toast.success(t("toastAdded"));
        } catch (error: unknown) {
          const axErr = error as { response?: { status?: number; data?: { message?: string } } };
          const status = axErr?.response?.status;
          const message = String(axErr?.response?.data?.message || "");
          if (status !== 404 && !message.toLowerCase().includes("order not found")) throw error;
          await createOrderMutation.mutateAsync({ items: [{ productId: product.id, variantId: selectedVariant?.id, quantity: selectedQuantity }] });
          toast.success(t("toastCreatedCart"));
        }
      } else {
        orderService.clearPlacedOrder();
        await createOrderMutation.mutateAsync({ items: [{ productId: product.id, variantId: selectedVariant?.id, quantity: selectedQuantity }] });
        toast.success(t("toastCreatedCart"));
      }
      await refetchCart();
    } catch (error: unknown) {
      const msg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(typeof msg === "string" ? msg : t("toastAddError"));
    } finally { setIsAddingToCart(false); }
  };

  return { isAddingToCart, handleAddToCart };
}
