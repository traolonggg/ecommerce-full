import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { OrderStatusBreakdown } from '@/services/admin.services';

interface OrderStatusBreakdownProps {
  data: OrderStatusBreakdown[];
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Chờ xử lý', color: 'bg-amber-500' },
  PAID: { label: 'Đã thanh toán', color: 'bg-blue-500' },
  PROCESSING: { label: 'Đang xử lý', color: 'bg-indigo-500' },
  SHIPPED: { label: 'Đang giao hàng', color: 'bg-purple-500' },
  DELIVERED: { label: 'Đã giao thành công', color: 'bg-emerald-500' },
  CANCELLED: { label: 'Đã huỷ', color: 'bg-rose-500' },
};

export function OrderStatusBreakdownCard({ data }: OrderStatusBreakdownProps) {
  const total = data.reduce((acc, curr) => acc + Number(curr.count || 0), 0);

  return (
    <Card className="col-span-1 lg:col-span-4">
      <CardHeader>
        <CardTitle>Trạng thái đơn hàng</CardTitle>
        <CardDescription>Phân bổ theo trạng thái thực tế</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
            Chưa có đơn hàng
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            {data.map((item) => {
              const count = Number(item.count || 0);
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              const meta = STATUS_LABELS[item.status] || {
                label: item.status,
                color: 'bg-gray-500',
              };

              return (
                <div key={item.status} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${meta.color}`} />
                      <span className="font-medium text-foreground">{meta.label}</span>
                    </div>
                    <span className="text-muted-foreground">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <Progress value={pct} className="h-2" />
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

