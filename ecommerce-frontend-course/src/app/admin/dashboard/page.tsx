'use client';

import { useQuery } from '@tanstack/react-query';
import { adminService } from '@/services/admin.services';
import { OrderStatsCard } from '@/components/admin/dashboard/order-stats-card';
import { RevenueChart } from '@/components/admin/dashboard/revenue-chart';
import { OrderStatusBreakdownCard } from '@/components/admin/dashboard/order-status-breakdown';
import { TopProductsTable } from '@/components/admin/dashboard/top-products-table';
import { Loader2 } from 'lucide-react';

export default function AdminDashboardPage() {
  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ['admin', 'dashboard', 'summary'],
    queryFn: () => adminService.getSummary(),
  });

  const { data: revenueDays = [], isLoading: loadingRevenue } = useQuery({
    queryKey: ['admin', 'dashboard', 'revenue-by-day'],
    queryFn: () => adminService.getRevenueByDay(),
  });

  const { data: orderStatuses = [], isLoading: loadingStatus } = useQuery({
    queryKey: ['admin', 'dashboard', 'order-status'],
    queryFn: () => adminService.getOrderStatusBreakdown(),
  });

  const { data: topProducts = [], isLoading: loadingTop } = useQuery({
    queryKey: ['admin', 'dashboard', 'top-products'],
    queryFn: () => adminService.getTopProducts(5),
  });

  const isInitialLoading =
    loadingSummary && loadingRevenue && loadingStatus && loadingTop;

  if (isInitialLoading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">
          Tổng quan kinh doanh
        </h2>
        <p className="text-sm text-muted-foreground">
          Thống kê hoạt động bán hàng, doanh thu và sản phẩm nổi bật
        </p>
      </div>

      {/* KPI Cards */}
      <OrderStatsCard summary={summary} />

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <RevenueChart data={revenueDays} />
        <OrderStatusBreakdownCard data={orderStatuses} />
      </div>

      {/* Top products */}
      <TopProductsTable products={topProducts} />
    </div>
  );
}

