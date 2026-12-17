'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ExternalLink, Eye, Loader2, Printer } from 'lucide-react';

import { adminService } from '@/services/admin.services';
import type { Order } from '@/types/api.types';
import { formatDateTime, formatVnd, getOrderStatus, ORDER_STATUSES } from '@/lib/admin/admin-utils';
import { OrderDetailView, OrderInvoice } from '@/components/admin/orders/order-detail-view';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export default function AdminOrdersPage() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'orders', page],
    queryFn: () => adminService.getOrders({ pageNumber: page, pageSize: 10 }),
  });

  const { data: detail, isLoading: loadingDetail } = useQuery({
    queryKey: ['admin', 'order', selectedId],
    queryFn: () => adminService.getOrderDetail(selectedId!),
    enabled: selectedId !== null,
  });

  const allOrders: Order[] = data?.items || [];
  // Backend chưa hỗ trợ lọc status, lọc trên trang hiện tại
  const orders = statusFilter ? allOrders.filter((o) => o.status === statusFilter) : allOrders;
  const total = data?.totalItems || 0;
  const totalPages = data?.totalPages || 1;

  return (
    <div className="space-y-6">
      <div className="print:hidden space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Quản lý đơn hàng</h2>
          <p className="text-sm text-muted-foreground">
            Theo dõi tiến độ, đơn đặt hàng và trạng thái giao hàng ({total} đơn hàng)
          </p>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0">
            <CardTitle>Danh sách đơn đặt hàng</CardTitle>
            <select
              aria-label="Lọc theo trạng thái"
              className="rounded-md border border-input bg-background px-3 py-1.5 text-sm shadow-sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Tất cả trạng thái</option>
              {Object.entries(ORDER_STATUSES).map(([value, meta]) => (
                <option key={value} value={value}>
                  {meta.label}
                </option>
              ))}
            </select>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="py-16 flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : orders.length === 0 ? (
              <div className="py-16 text-center text-muted-foreground">Không có đơn hàng nào</div>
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
                    {orders.map((order) => {
                      const st = getOrderStatus(order.status);
                      return (
                        <tr key={order.id} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3 font-mono font-bold text-foreground">
                            {order.orderNumber || `#${order.id}`}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-foreground">
                              {order.customerName || 'Khách vãng lai'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {order.customerPhone || order.customerEmail || ''}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-muted-foreground text-xs">
                            {formatDateTime(order.createdAt)}
                          </td>
                          <td className="px-4 py-3 font-bold text-primary">
                            {formatVnd(order.totalAmount ?? 0)}
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant={st.variant}>{st.label}</Badge>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Xem nhanh"
                                aria-label="Xem nhanh"
                                onClick={() => setSelectedId(order.id)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button asChild variant="ghost" size="icon" className="h-8 w-8" title="Mở trang chi tiết">
                                <Link href={`/admin/orders/${order.id}`} aria-label="Mở trang chi tiết">
                                  <ExternalLink className="h-4 w-4" />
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

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-border pt-4 mt-4">
                <span className="text-sm text-muted-foreground">
                  Trang {page} / {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    Trang trước
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Trang sau
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modal chi tiết đơn hàng */}
      <Dialog open={selectedId !== null} onOpenChange={(open) => !open && setSelectedId(null)}>
        <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto print:hidden">
          <DialogHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pr-8">
            <DialogTitle>
              Đơn hàng {detail?.order.orderNumber || (selectedId ? `#${selectedId}` : '')}
            </DialogTitle>
            <Button variant="outline" size="sm" className="gap-2" disabled={!detail} onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> In hoá đơn
            </Button>
          </DialogHeader>
          <OrderDetailView key={selectedId ?? 0} data={detail} isLoading={loadingDetail} />
        </DialogContent>
      </Dialog>

      {selectedId !== null && <OrderInvoice data={detail} />}
    </div>
  );
}
