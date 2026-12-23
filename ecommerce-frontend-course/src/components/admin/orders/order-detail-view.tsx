'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Package } from 'lucide-react';
import { toast } from 'sonner';

import { adminService } from '@/services/admin.services';
import type { OrderDetailedResponse } from '@/types/api.types';
import {
  apiErrorMessage,
  formatDateTime,
  formatVnd,
  getOrderStatus,
  getSelectableOrderStatuses,
  PAYMENT_STATUSES,
} from '@/lib/admin/admin-utils';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

export function OrderDetailView({
  data,
  isLoading,
}: {
  data?: OrderDetailedResponse;
  isLoading?: boolean;
}) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);
  const [adminNote, setAdminNote] = useState('');

  const updateMutation = useMutation({
    mutationFn: () =>
      adminService.updateOrderStatus(data!.order.id, {
        status: status ?? data!.order.status ?? 'pending',
        paymentStatus: (paymentStatus ?? data!.order.paymentStatus) as never,
        adminNote: adminNote.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success('Đã cập nhật trạng thái đơn hàng');
      setStatus(null);
      setPaymentStatus(null);
      setAdminNote('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'order'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Không thể cập nhật trạng thái')),
  });

  if (isLoading || !data) {
    return (
      <div className="h-64 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const { order, products = [], workflow = [], payment } = data;
  const st = getOrderStatus(order.status);
  const currentStatus = status ?? order.status ?? 'pending';
  const currentPayment = paymentStatus ?? order.paymentStatus ?? '';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cột trái: dòng hàng + tổng tiền */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Sản phẩm trong đơn ({products.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {products.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Đơn hàng chưa có sản phẩm
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {products.map((item) => (
                    <div key={item.id} className="py-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="h-12 w-12 rounded-md border border-border shrink-0">
                          <AvatarImage src={item.productImage || item.product?.imageUrl} />
                          <AvatarFallback className="rounded-md">
                            <Package className="h-5 w-5 text-muted-foreground" />
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground text-sm truncate">
                            {item.productName || item.product?.name || 'Sản phẩm'}
                          </p>
                          {item.variantTitle && (
                            <p className="text-xs text-muted-foreground">
                              Phân loại: {item.variantTitle}
                            </p>
                          )}
                          {item.productSku && (
                            <p className="text-xs text-muted-foreground font-mono">
                              SKU: {item.productSku}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            {formatVnd(item.price)} × {item.quantity}
                          </p>
                        </div>
                      </div>
                      <div className="text-right font-bold text-foreground shrink-0">
                        {formatVnd(item.subtotal ?? item.price * item.quantity)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-border pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Tạm tính</span>
                  <span>{formatVnd(order.subtotal ?? 0)}</span>
                </div>
                {Number(order.discountAmount ?? 0) > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Giảm giá {order.coupon ? `(${order.coupon.code})` : ''}</span>
                    <span>-{formatVnd(order.discountAmount ?? 0)}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted-foreground">
                  <span>Phí vận chuyển</span>
                  <span>{formatVnd(order.shippingFee ?? 0)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg text-primary pt-2 border-t border-border">
                  <span>Tổng tiền</span>
                  <span>{formatVnd(order.totalAmount ?? 0)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Lịch sử trạng thái */}
          <Card>
            <CardHeader>
              <CardTitle>Lịch sử xử lý</CardTitle>
            </CardHeader>
            <CardContent>
              {workflow.length === 0 ? (
                <p className="text-sm text-muted-foreground">Chưa có lịch sử</p>
              ) : (
                <ol className="relative border-l border-border ml-2 space-y-4">
                  {workflow.map((step) => (
                    <li key={step.id} className="ml-4">
                      <span
                        className={`absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full ${getOrderStatus(step.status).color}`}
                      />
                      <p className="text-sm font-medium text-foreground">
                        {getOrderStatus(step.status).label}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTime(step.createdAt)}
                        {step.user?.name ? ` · ${step.user.name}` : ''}
                      </p>
                      {step.note && (
                        <p className="text-xs text-muted-foreground italic mt-0.5">{step.note}</p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Cột phải: cập nhật trạng thái + giao nhận + thanh toán */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Cập nhật trạng thái</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="orderStatus">Trạng thái đơn</Label>
                <select
                  id="orderStatus"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
                  value={currentStatus}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  {getSelectableOrderStatuses(order.status).map((value) => (
                    <option key={value} value={value}>
                      {getOrderStatus(value).label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="paymentStatus">Trạng thái thanh toán</Label>
                <select
                  id="paymentStatus"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
                  value={currentPayment}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                >
                  {Object.entries(PAYMENT_STATUSES).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="adminNote">Ghi chú nội bộ</Label>
                <textarea
                  id="adminNote"
                  rows={2}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder={order.adminNote || 'Ghi chú cho đơn hàng...'}
                />
              </div>

              <Button
                className="w-full"
                disabled={updateMutation.isPending}
                onClick={() => updateMutation.mutate()}
              >
                {updateMutation.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Thông tin giao nhận</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Người nhận</p>
                <p className="font-semibold text-foreground">
                  {order.customerName || 'Khách vãng lai'}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Số điện thoại</p>
                <p className="font-medium text-foreground">{order.customerPhone || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="font-medium text-foreground">{order.customerEmail || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Địa chỉ nhận hàng</p>
                <p className="font-medium text-foreground">{order.shippingAddress || '—'}</p>
              </div>
              {order.customerNote && (
                <div>
                  <p className="text-xs text-muted-foreground">Ghi chú của khách</p>
                  <p className="italic text-muted-foreground text-xs">{order.customerNote}</p>
                </div>
              )}
              {order.adminNote && (
                <div>
                  <p className="text-xs text-muted-foreground">Ghi chú nội bộ</p>
                  <p className="italic text-muted-foreground text-xs">{order.adminNote}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Thanh toán</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Trạng thái</span>
                <Badge variant={order.paymentStatus === 'paid' ? 'default' : 'outline'}>
                  {PAYMENT_STATUSES[order.paymentStatus ?? ''] ?? order.paymentStatus ?? '—'}
                </Badge>
              </div>
              <Separator />
              {payment ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Phương thức</span>
                    <span className="font-medium uppercase">{payment.paymentMethod}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Số tiền</span>
                    <span className="font-medium">{formatVnd(payment.amount)}</span>
                  </div>
                  {payment.transactionId && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">Mã giao dịch</span>
                      <span className="font-mono text-xs truncate">{payment.transactionId}</span>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-muted-foreground">Chưa có giao dịch thanh toán</p>
              )}
            </CardContent>
          </Card>

          <div className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3">
            <span className="text-sm text-muted-foreground">Trạng thái hiện tại</span>
            <Badge variant={st.variant}>{st.label}</Badge>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Hoá đơn tĩnh, chỉ hiện khi in */
export function OrderInvoice({ data }: { data?: OrderDetailedResponse }) {
  if (!data) return null;
  const { order, products = [] } = data;

  return (
    <div className="hidden print:block text-black bg-white p-8 text-sm">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-bold">HOÁ ĐƠN BÁN HÀNG</h1>
          <p className="text-xs text-gray-600">Mã đơn: {order.orderNumber || `#${order.id}`}</p>
          <p className="text-xs text-gray-600">Ngày đặt: {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="text-right text-xs text-gray-600">
          <p className="font-semibold text-black">Ecommerce Store</p>
          <p>Hotline: 1900 0000</p>
          <p>support@example.com</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4 text-xs">
        <div>
          <p className="font-semibold">Khách hàng</p>
          <p>{order.customerName || 'Khách vãng lai'}</p>
          <p>{order.customerPhone || ''}</p>
          <p>{order.customerEmail || ''}</p>
        </div>
        <div>
          <p className="font-semibold">Địa chỉ giao hàng</p>
          <p>{order.shippingAddress || '—'}</p>
        </div>
      </div>

      <table className="w-full border-collapse text-xs mb-4">
        <thead>
          <tr className="border-y border-gray-400 text-left">
            <th className="py-1.5">Sản phẩm</th>
            <th className="py-1.5 text-center">SL</th>
            <th className="py-1.5 text-right">Đơn giá</th>
            <th className="py-1.5 text-right">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          {products.map((item) => (
            <tr key={item.id} className="border-b border-gray-200">
              <td className="py-1.5">
                {item.productName || item.product?.name}
                {item.variantTitle ? ` — ${item.variantTitle}` : ''}
              </td>
              <td className="py-1.5 text-center">{item.quantity}</td>
              <td className="py-1.5 text-right">{formatVnd(item.price)}</td>
              <td className="py-1.5 text-right">
                {formatVnd(item.subtotal ?? item.price * item.quantity)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="ml-auto w-64 space-y-1 text-xs">
        <div className="flex justify-between">
          <span>Tạm tính</span>
          <span>{formatVnd(order.subtotal ?? 0)}</span>
        </div>
        <div className="flex justify-between">
          <span>Giảm giá</span>
          <span>-{formatVnd(order.discountAmount ?? 0)}</span>
        </div>
        <div className="flex justify-between">
          <span>Phí vận chuyển</span>
          <span>{formatVnd(order.shippingFee ?? 0)}</span>
        </div>
        <div className="flex justify-between border-t border-gray-400 pt-1 font-bold text-sm">
          <span>Tổng cộng</span>
          <span>{formatVnd(order.totalAmount ?? 0)}</span>
        </div>
      </div>

      <p className="mt-8 text-center text-[11px] text-gray-500">
        Cảm ơn quý khách đã mua hàng!
      </p>
    </div>
  );
}
