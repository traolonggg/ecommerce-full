'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { Eye, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { adminService } from '@/services/admin.services';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

const STATUS_MAP: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' | 'destructive' }> = {
  PENDING: { label: 'Chờ xử lý', variant: 'outline' },
  PAID: { label: 'Đã thanh toán', variant: 'default' },
  PROCESSING: { label: 'Đang chuẩn bị', variant: 'secondary' },
  SHIPPED: { label: 'Đang vận chuyển', variant: 'secondary' },
  DELIVERED: { label: 'Đã giao hàng', variant: 'default' },
  CANCELLED: { label: 'Đã huỷ', variant: 'destructive' },
};

export default function AdminOrdersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);
  const [newStatus, setNewStatus] = useState<string>('PROCESSING');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'orders', page],
    queryFn: () =>
      adminService.getOrders({
        pageNumber: page,
        pageSize: 10,
      }),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ orderId, status }: { orderId: number; status: string }) =>
      adminService.updateOrderStatus(orderId, { status }),
    onSuccess: () => {
      toast.success('Đã cập nhật trạng thái đơn hàng');
      setSelectedOrder(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Không thể cập nhật trạng thái đơn hàng');
    },
  });

  const orders = data?.items || [];
  const total = data?.totalItems || 0;
  const totalPages = data?.totalPages || 1;

  const formatVnd = (val: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(val || 0);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Quản lý đơn hàng
          </h2>
          <p className="text-sm text-muted-foreground">
            Theo dõi tiến độ, đơn đặt hàng và trạng thái giao hàng ({total} đơn hàng)
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách đơn đặt hàng</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-16 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : orders.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">
              Chưa có đơn hàng nào
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-muted/50 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-4 py-3">Mã đơn</th>
                    <th className="px-4 py-3">Khách hàng</th>
                    <th className="px-4 py-3">Ngày đặt</th>
                    <th className="px-4 py-3">Tổng tiền</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.map((order: any) => {
                    const st = STATUS_MAP[order.status] || {
                      label: order.status,
                      variant: 'secondary' as const,
                    };
                    return (
                      <tr key={order.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-foreground">
                          {order.orderNumber || `#${order.id}`}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">
                            {order.customerName || order.user?.name || 'Khách vãng lai'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {order.customerPhone || order.customerEmail || ''}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {order.createdAt
                            ? new Date(order.createdAt).toLocaleDateString('vi-VN', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : '—'}
                        </td>
                        <td className="px-4 py-3 font-bold text-primary">
                          {formatVnd(Number(order.totalAmount || 0))}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={st.variant}>{st.label}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() => {
                                setSelectedOrder(order);
                                setNewStatus(order.status || 'PROCESSING');
                              }}
                            >
                              Đổi trạng thái
                            </Button>
                            <Button
                              asChild
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-foreground"
                              title="Xem chi tiết"
                            >
                              <Link href={`/admin/orders/${order.id}`}>
                                <Eye className="h-4 w-4" />
                              </Link>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border pt-4 mt-4">
              <span className="text-sm text-muted-foreground">
                Trang {page} / {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Trang trước
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Trang sau
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog Change Status */}
      <Dialog
        open={Boolean(selectedOrder)}
        onOpenChange={(open) => !open && setSelectedOrder(null)}
      >
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Cập nhật trạng thái đơn hàng</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground">
              Đơn hàng: <span className="font-bold text-foreground">{selectedOrder?.orderNumber || `#${selectedOrder?.id}`}</span>
            </p>

            <div className="space-y-2">
              <Label htmlFor="statusSelect">Chọn trạng thái mới</Label>
              <select
                id="statusSelect"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
              >
                <option value="PENDING">Chờ xử lý (PENDING)</option>
                <option value="PAID">Đã thanh toán (PAID)</option>
                <option value="PROCESSING">Đang chuẩn bị hàng (PROCESSING)</option>
                <option value="SHIPPED">Đang vận chuyển (SHIPPED)</option>
                <option value="DELIVERED">Đã giao thành công (DELIVERED)</option>
                <option value="CANCELLED">Đã huỷ đơn (CANCELLED)</option>
              </select>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedOrder(null)}
              >
                Huỷ
              </Button>
              <Button
                type="button"
                disabled={updateStatusMutation.isPending}
                onClick={() => {
                  if (selectedOrder) {
                    updateStatusMutation.mutate({
                      orderId: selectedOrder.id,
                      status: newStatus,
                    });
                  }
                }}
              >
                {updateStatusMutation.isPending ? 'Đang lưu...' : 'Xác nhận'}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

