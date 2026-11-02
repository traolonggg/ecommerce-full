'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import type { DayData } from '@/services/admin.services';

interface RevenueChartProps {
  data: DayData[];
  title?: string;
  description?: string;
}

export function RevenueChart({
  data,
  title = 'Doanh thu theo ngày',
  description = 'Thống kê doanh thu gần đây (VNĐ)',
}: RevenueChartProps) {
  const maxRevenue = Math.max(...data.map((d) => Number(d.revenue || d.total || 0)), 1);

  const formatVndShort = (val: number) => {
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
    if (val >= 1_000) return `${(val / 1_000).toFixed(0)}k`;
    return String(val);
  };

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return `${d.getDate()}/${d.getMonth() + 1}`;
    } catch {
      return dateStr;
    }
  };

  return (
    <Card className="col-span-1 lg:col-span-8">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
            Chưa có dữ liệu doanh thu trong khoảng thời gian này
          </div>
        ) : (
          <div className="space-y-4">
            <div className="h-64 flex items-end gap-2 sm:gap-4 pt-6 pb-2 px-2 border-b border-border">
              {data.map((item, idx) => {
                const val = Number(item.revenue || item.total || 0);
                const heightPct = Math.max(Math.round((val / maxRevenue) * 100), 4);

                return (
                  <div
                    key={idx}
                    className="flex-1 flex flex-col items-center gap-1 group relative h-full justify-end"
                  >
                    {/* Tooltip on hover */}
                    <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-popover text-popover-foreground text-[11px] font-medium py-1 px-2 rounded shadow-md pointer-events-none whitespace-nowrap z-20 border border-border">
                      {new Intl.NumberFormat('vi-VN', {
                        style: 'currency',
                        currency: 'VND',
                      }).format(val)}
                    </div>

                    {/* Bar */}
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full bg-primary/80 group-hover:bg-primary transition-all rounded-t-md min-h-[4px]"
                    />

                    {/* Label Date */}
                    <span className="text-[11px] text-muted-foreground truncate w-full text-center mt-1">
                      {formatDate(item.date)}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground px-2">
              <span>0 đ</span>
              <span>Cao nhất: {formatVndShort(maxRevenue)} đ</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

