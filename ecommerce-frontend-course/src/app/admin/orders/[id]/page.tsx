'use client';

import { use } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { adminService } from '@/services/admin.services';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Label } from '@/components/ui/label';

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const orderId = parseInt(id, 10);
  const queryClient = useQueryClient();

  const { data: order, isLoading, error } = useQuery({
    queryKey: ['admin', 'order', orderId],
    queryFn: () => adminService.getOrderDetail(orderId),
    enabled: !Number.isNaN(orderId),
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: string) =>
      adminService.updateOrderStatus(orderId, { status }),
    onSuccess: () => {
      toast.success('Đã cập nhật trạng thái đơn hàng');
      queryClient.invalidateQueries({ queryKey: ['admin', 'order', orderId] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Không thể cập nhật trạng thái');
    },
  });

  if (isLoading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-destructive font-medium">Không tìm thấy đơn hàng #{id}</p>
        <Button asChild variant="outline">
          <Link href="/admin/orders">Quay lại danh sách</Link>
        </Button>
      </div>
    );
  }

  const formatVnd = (val: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(val || 0);
  };

  const items = order.items || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon" className="h-8 w-8">
            <Link href="/admin/orders">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Đơn hàng {order.orderNumber || `#${order.id}`}
            </h2>
            <p className="text-xs text-muted-foreground">
              Ngày đặt:{' '}
              {new Date(order.createdAt).toLocaleDateString('vi-VN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-sm px-3 py-1">
            Trạng thái: <span className="font-bold ml-1">{order.status}</span>
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Line items */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Sản phẩm trong đơn ({items.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-border">
                {items.map((item: any) => (
                  <div key={item.id} className="py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-12 w-12 rounded-md border border-border">
                        <AvatarImage src={item.product?.imageUrl} />
                        <AvatarFallback className="rounded-md">P</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-semibold text-foreground text-sm">
                          {item.product?.name || 'Sản phẩm'}
                        </p>
                        {item.variant && (
                          <p className="text-xs text-muted-foreground">
                            Phân loại: {item.variant.name || item.variant.sku}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {formatVnd(Number(item.unitPrice || 0))} x {item.quantity}
                        </p>
                      </div>
                    </div>
                    <div className="text-right font-bold text-foreground">
                      {formatVnd(Number(item.totalPrice || 0))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Order total calc */}
              <div className="border-t border-border pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Tạm tính</span>
                  <span>{formatVnd(Number(order.subtotal || 0))}</span>
                </div>
                {Number(order.discountAmount || 0) > 0 && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Giảm giá</span>
                    <span>-{formatVnd(Number(order.discountAmount))}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted-foreground">
                  <span>Phí vận chuyển</span>
                  <span>{formatVnd(Number(order.shippingFee || 0))}</span>
                </div>
                <div className="flex justify-between font-bold text-lg text-primary pt-2 border-t border-border">
                  <span>Tổng tiền</span>
                  <span>{formatVnd(Number(order.totalAmount || 0))}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right: Customer & Actions */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Cập nhật trạng thái</CardTitle>
              <CardDescription>Xử lý quy trình đơn hàng</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="orderStatus">Trạng thái đơn</Label>
                <select
                  id="orderStatus"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
                  value={order.status}
                  onChange={(e) => updateStatusMutation.mutate(e.target.value)}
                  disabled={updateStatusMutation.isPending}
                >
                  <option value="PENDING">Chờ xử lý (PENDING)</option>
                  <option value="PAID">Đã thanh toán (PAID)</option>
                  <option value="PROCESSING">Đang chuẩn bị hàng (PROCESSING)</option>
                  <option value="SHIPPED">Đang vận chuyển (SHIPPED)</option>
                  <option value="DELIVERED">Đã giao thành công (DELIVERED)</option>
                  <option value="CANCELLED">Đã huỷ đơn (CANCELLED)</option>
                </select>
              </div>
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
                  {order.customerName || order.user?.name || 'Khách vãng lai'}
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
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

