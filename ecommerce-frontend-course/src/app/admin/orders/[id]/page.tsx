'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { ArrowLeft, Loader2, Printer } from 'lucide-react';

import { adminService } from '@/services/admin.services';
import { formatDateTime, getOrderStatus } from '@/lib/admin/admin-utils';
import { OrderDetailView, OrderInvoice } from '@/components/admin/orders/order-detail-view';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const orderId = parseInt(id, 10);

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin', 'order', orderId],
    queryFn: () => adminService.getOrderDetail(orderId),
    enabled: !Number.isNaN(orderId),
  });

  if (isLoading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-destructive font-medium">Không tìm thấy đơn hàng #{id}</p>
        <Button asChild variant="outline">
          <Link href="/admin/orders">Quay lại danh sách</Link>
        </Button>
      </div>
    );
  }

  const st = getOrderStatus(data.order.status);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon" className="h-8 w-8">
            <Link href="/admin/orders">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Đơn hàng {data.order.orderNumber || `#${data.order.id}`}
            </h2>
            <p className="text-xs text-muted-foreground">
              Ngày đặt: {formatDateTime(data.order.createdAt)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={st.variant}>{st.label}</Badge>
          <Button variant="outline" size="sm" className="gap-2" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> In hoá đơn
          </Button>
        </div>
      </div>

      <div className="print:hidden">
        <OrderDetailView data={data} />
      </div>
      <OrderInvoice data={data} />
    </div>
  );
}
