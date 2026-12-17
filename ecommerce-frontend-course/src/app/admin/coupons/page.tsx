'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Copy, Edit, Loader2, Plus, Search, TicketPercent, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { adminService, type CouponItem } from '@/services/admin.services';
import { apiErrorMessage, formatVnd } from '@/lib/admin/admin-utils';
import { CouponFormDialog } from '@/components/admin/coupons/coupon-form-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

function couponState(c: CouponItem) {
  const now = Date.now();
  if (!c.isActive) return { label: 'Tắt', variant: 'secondary' as const };
  if (new Date(c.validUntil).getTime() < now) return { label: 'Hết hạn', variant: 'destructive' as const };
  if (new Date(c.validFrom).getTime() > now) return { label: 'Sắp diễn ra', variant: 'outline' as const };
  if (c.usageLimit && (c.usedCount ?? 0) >= c.usageLimit)
    return { label: 'Hết lượt', variant: 'destructive' as const };
  return { label: 'Đang chạy', variant: 'default' as const };
}

export default function AdminCouponsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [code, setCode] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CouponItem | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'coupons', page, code, activeFilter],
    queryFn: () =>
      adminService.getCoupons({
        pageNumber: page,
        pageSize: 10,
        code: code.trim() || undefined,
        isActive: activeFilter === '' ? undefined : activeFilter === 'true',
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteCoupon(id),
    onSuccess: () => {
      toast.success('Đã xoá mã giảm giá');
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Không thể xoá coupon')),
  });

  const toggleMutation = useMutation({
    mutationFn: (c: CouponItem) => adminService.updateCoupon(c.id, { isActive: !c.isActive }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] }),
    onError: (err) => toast.error(apiErrorMessage(err, 'Không thể cập nhật trạng thái')),
  });

  const coupons = data?.items || [];
  const total = data?.totalItems || 0;
  const totalPages = data?.totalPages || 1;

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Quản lý mã giảm giá</h2>
          <p className="text-sm text-muted-foreground">
            Chương trình khuyến mãi và voucher giảm giá cho khách hàng ({total} mã)
          </p>
        </div>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="h-4 w-4" /> Tạo mã coupon
        </Button>
      </div>

      <Card>
        <CardHeader className="space-y-3">
          <CardTitle>Danh sách mã giảm giá</CardTitle>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm theo mã..."
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  setPage(1);
                }}
                className="pl-9"
              />
            </div>
            <select
              aria-label="Lọc trạng thái"
              className="rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả</option>
              <option value="true">Đang bật</option>
              <option value="false">Đang tắt</option>
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-16 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : coupons.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">Chưa có mã giảm giá nào</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-muted/50 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-4 py-3">Mã Code</th>
                    <th className="px-4 py-3">Mức giảm</th>
                    <th className="px-4 py-3">Đơn tối thiểu</th>
                    <th className="px-4 py-3">Thời hạn</th>
                    <th className="px-4 py-3">Lượt dùng</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {coupons.map((c) => {
                    const state = couponState(c);
                    return (
                      <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 font-mono font-bold text-foreground">
                            <TicketPercent className="h-4 w-4 text-primary" />
                            <span>{c.code}</span>
                            <button
                              type="button"
                              className="text-muted-foreground hover:text-foreground"
                              aria-label={`Sao chép mã ${c.code}`}
                              onClick={() => {
                                navigator.clipboard.writeText(c.code);
                                toast.success('Đã sao chép mã');
                              }}
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          {c.description && (
                            <p className="text-xs text-muted-foreground">{c.description}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-semibold text-primary">
                          {c.discountType === 'percentage'
                            ? `${Number(c.discountValue)}%`
                            : formatVnd(c.discountValue)}
                          {c.discountType === 'percentage' && c.maxDiscountAmount ? (
                            <p className="text-[11px] font-normal text-muted-foreground">
                              Tối đa {formatVnd(c.maxDiscountAmount)}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{formatVnd(c.minOrderAmount)}</td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {new Date(c.validFrom).toLocaleDateString('vi-VN')} –{' '}
                          {new Date(c.validUntil).toLocaleDateString('vi-VN')}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <Badge variant="outline">
                            {c.usedCount || 0} / {c.usageLimit ?? '∞'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            disabled={toggleMutation.isPending}
                            onClick={() => toggleMutation.mutate(c)}
                            title={c.isActive ? 'Bấm để tắt' : 'Bấm để bật'}
                          >
                            <Badge variant={state.variant}>{state.label}</Badge>
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              title="Sửa mã"
                              aria-label="Sửa mã"
                              onClick={() => {
                                setEditing(c);
                                setDialogOpen(true);
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              title="Xoá mã"
                              aria-label="Xoá mã"
                              disabled={deleteMutation.isPending}
                              onClick={() => {
                                if (confirm(`Bạn có chắc muốn xoá mã coupon "${c.code}"?`)) {
                                  deleteMutation.mutate(c.id);
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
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

      <CouponFormDialog open={dialogOpen} onOpenChange={setDialogOpen} coupon={editing} />
    </div>
  );
}
