'use client';

import { useState, useEffect, useMemo } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ShoppingCart, ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { useCart, useUpdateOrderItem, useDeleteOrderItem } from "@/hooks/use-orders";
import type { OrderItem } from "@/types/api.types";
import type { Locale } from "@/i18n/config";
import { CartItemRow, type CartItemDisplay } from "./cart-item-row";
import { CartSummarySidebar } from "./cart-summary-sidebar";
import { ShopCartDialogs } from "./shopcart-dialogs";

export function ShopCart() {
  const t = useTranslations("shopcart");
  const tCommon = useTranslations("common");
  const locale = useLocale() as Locale;
  const { data: cart, isLoading: isLoadingCart } = useCart();
  const updateOrderItemMutation = useUpdateOrderItem();
  const deleteOrderItemMutation = useDeleteOrderItem();

  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const [itemToRemove, setItemToRemove] = useState<number | null>(null);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);

  const cartItems: CartItemDisplay[] = useMemo(() => {
    const items = cart?.orderItems || cart?.items || [];
    if (items.length === 0) return [];
    return [...items].sort((a, b) => a.id - b.id).map((item: OrderItem) => ({
      id: item.id, productId: item.productId, variantId: item.variantId,
      variantTitle: item.variantTitle,
      name: item.productName || item.product?.name || t("productFallback", { id: item.productId }),
      price: typeof item.price === "string" ? parseFloat(item.price) : (item.price || 0),
      compareAtPrice: item.product?.compareAtPrice ? (typeof item.product.compareAtPrice === "string" ? parseFloat(item.product.compareAtPrice) : item.product.compareAtPrice) : 0,
      quantity: item.quantity,
      imageUrl: item.productImage || item.product?.imageUrl || "",
      sku: item.productSku || item.product?.sku || "",
    }));
  }, [cart?.orderItems, cart?.items, t]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedItems(cartItems.length > 0 ? new Set(cartItems.map(item => item.id)) : new Set());
  }, [cartItems]);

  const handleDeleteItem = async (itemId: number) => {
    if (!cart?.id) return;
    try {
      await deleteOrderItemMutation.mutateAsync({ orderId: cart.id, itemId });
      setSelectedItems(prev => { const s = new Set(prev); s.delete(itemId); return s; });
      setItemToDelete(null);
    } catch { /* error displayed via mutation onError */ }
  };

  const handleToggleSelect = (itemId: number) => {
    if (selectedItems.has(itemId)) setItemToRemove(itemId);
    else setSelectedItems(prev => { const s = new Set(prev); s.add(itemId); return s; });
  };

  const handleSelectAll = () => {
    const allSelected = selectedItems.size === cartItems.length && cartItems.length > 0;
    if (allSelected) setItemToRemove(-1);
    else setSelectedItems(new Set(cartItems.map(i => i.id)));
  };

  const handleQuantityChange = async (itemId: number, newQuantity: number) => {
    if (newQuantity < 1 || !cart?.id) return;
    try {
      await updateOrderItemMutation.mutateAsync({ orderId: cart.id, itemId, data: { quantity: newQuantity } });
    } catch { /* error displayed via mutation onError */ }
  };

  const handleRemoveConfirm = (id: number | -1) => {
    if (id === -1) setSelectedItems(new Set());
    else setSelectedItems(prev => { const s = new Set(prev); s.delete(id); return s; });
    setItemToRemove(null);
  };

  if (isLoadingCart) return (
    <div className="state-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
  );

  const allSelected = cartItems.length > 0 && selectedItems.size === cartItems.length;

  return (
    <>
      <div className="page-container">
        <div className="breadcrumb">
          <Link href="/product/catalog" className="breadcrumb-link">{tCommon("productList")}</Link>
          <span>/</span>
          <span className="text-foreground">{t("breadcrumb")}</span>
        </div>
        <Link href="/product/catalog">
          <Button variant="ghost" className="mb-6"><ArrowLeft className="h-4 w-4 mr-2" />{tCommon("back")}</Button>
        </Link>
        <div className="mb-6">
          <h1 className="page-title">{t("title")}</h1>
          <p className="text-muted-foreground mt-2">{t("itemCount", { count: cartItems.length })}</p>
        </div>

        {cartItems.length === 0 ? (
          <Card><CardContent className="p-12 text-center">
            <ShoppingCart className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-semibold text-foreground mb-2">{t("empty")}</h2>
            <p className="text-muted-foreground mb-6">{t("emptyDesc")}</p>
            <Link href="/product/catalog"><Button>{t("continueShopping")}</Button></Link>
          </CardContent></Card>
        ) : (
          <div className="detail-grid">
            <div className="lg:col-span-2 space-y-4">
              <Card><CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <Checkbox checked={allSelected} onCheckedChange={handleSelectAll} className="data-[state=checked]:bg-primary data-[state=checked]:border-primary" />
                  <span className="font-medium text-foreground">{t("selectAll", { selected: selectedItems.size, total: cartItems.length })}</span>
                </div>
              </CardContent></Card>
              {cartItems.map((item) => (
                <Card key={item.id}><CardContent className="p-4">
                  <CartItemRow item={item} isSelected={selectedItems.has(item.id)} locale={locale} onToggleSelect={handleToggleSelect} onQuantityChange={handleQuantityChange} onDeleteClick={(id) => setItemToDelete(id)} labels={{ sku: tCommon("sku"), quantity: t("quantity"), subtotal: t("subtotal"), discountBadge: (pct) => t("discountBadge", { percent: pct }) }} />
                </CardContent></Card>
              ))}
            </div>
            <div className="detail-sidebar">
              <CartSummarySidebar cartItems={cartItems} selectedItems={selectedItems} locale={locale} labels={{ summary: t("summary"), selectedCount: t("selectedCount"), totalQuantity: t("totalQuantity"), totalPrice: t("totalPrice"), checkout: (count) => t("checkout", { count }), continueShopping: t("continueShopping") }} />
            </div>
          </div>
        )}
      </div>

      <ShopCartDialogs
        cartItems={cartItems}
        itemToRemove={itemToRemove}
        itemToDelete={itemToDelete}
        onRemoveClose={() => setItemToRemove(null)}
        onRemoveConfirm={handleRemoveConfirm}
        onDeleteClose={() => setItemToDelete(null)}
        onDeleteConfirm={(id) => void handleDeleteItem(id)}
        labels={{ confirmUnselect: t("confirmUnselect"), confirmUnselectAll: t("confirmUnselectAll"), confirmUnselectItem: (name) => t("confirmUnselectItem", { name }), confirmDelete: t("confirmDelete"), confirmDeleteDesc: (name) => t("confirmDeleteDesc", { name }), cancel: tCommon("cancel"), confirm: tCommon("confirm"), delete: tCommon("delete") }}
      />
    </>
  );
}
