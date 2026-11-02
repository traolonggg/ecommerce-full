import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, ShoppingBag, Users, Package } from 'lucide-react';
import type { DashboardSummary } from '@/services/admin.services';

interface OrderStatsCardProps {
  summary?: DashboardSummary;
}

export function OrderStatsCard({ summary }: OrderStatsCardProps) {
  const formatVnd = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(amount || 0);
  };

  const cards = [
    {
      title: 'Tổng doanh thu',
      value: formatVnd(summary?.totalRevenue || 0),
      description: 'Doanh thu các đơn thành công',
      icon: DollarSign,
      color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40',
    },
    {
      title: 'Tổng đơn hàng',
      value: summary?.totalOrders || 0,
      description: 'Tổng số đơn đã đặt',
      icon: ShoppingBag,
      color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/40',
    },
    {
      title: 'Khách hàng',
      value: summary?.newUsers || 0,
      description: 'Người dùng trong hệ thống',
      icon: Users,
      color: 'text-violet-600 bg-violet-50 dark:bg-violet-950/40',
    },
    {
      title: 'Sản phẩm',
      value: summary?.newProducts || 0,
      description: 'Số sản phẩm trên sàn',
      icon: Package,
      color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/40',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <Card key={c.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {c.title}
              </CardTitle>
              <div className={`p-2 rounded-lg ${c.color}`}>
                <Icon className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold tracking-tight">{c.value}</div>
              <p className="text-xs text-muted-foreground mt-1">{c.description}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

