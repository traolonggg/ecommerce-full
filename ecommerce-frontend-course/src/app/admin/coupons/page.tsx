'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, TicketPercent, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { adminService, type CouponItem } from '@/services/admin.services';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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

export default function AdminCouponsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const [formData, setFormData] = useState({
    code: '',
    description: '',
    discountType: 'percentage' as 'percentage' | 'fixed_amount',
    discountValue: 10,
    minOrderAmount: 0,
    maxDiscountAmount: 0,
    validFrom: new Date().toISOString().split('T')[0],
    validUntil: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    usageLimit: 100,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'coupons', page],
    queryFn: () =>
      adminService.getCoupons({
        pageNumber: page,
        pageSize: 10,
      }),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      adminService.createCoupon({
        code: formData.code.toUpperCase().trim(),
        description: formData.description,
        discountType: formData.discountType,
        discountValue: Number(formData.discountValue),
        minOrderAmount: Number(formData.minOrderAmount),
        maxDiscountAmount: formData.maxDiscountAmount ? Number(formData.maxDiscountAmount) : null,
        validFrom: new Date(formData.validFrom).toISOString(),
        validUntil: new Date(formData.validUntil).toISOString(),
        usageLimit: formData.usageLimit ? Number(formData.usageLimit) : null,
      }),
    onSuccess: () => {
      toast.success('Đã tạo mã giảm giá mới');
      setIsDialogOpen(false);
      setFormData({
        code: '',
        description: '',
        discountType: 'percentage',
        discountValue: 10,
        minOrderAmount: 0,
        maxDiscountAmount: 0,
        validFrom: new Date().toISOString().split('T')[0],
        validUntil: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        usageLimit: 100,
      });
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Không thể tạo mã giảm giá');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminService.deleteCoupon(id),
    onSuccess: () => {
      toast.success('Đã xoá mã giảm giá');
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Không thể xoá coupon');
    },
  });

  const coupons = data?.items || [];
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
            Quản lý mã giảm giá
          </h2>
          <p className="text-sm text-muted-foreground">
            Chương trình khuyến mãi và voucher giảm giá cho khách hàng ({total} mã)
          </p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Tạo mã coupon
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách mã giảm giá</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-16 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : coupons.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">
              Chưa có mã giảm giá nào
            </div>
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
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {coupons.map((c: CouponItem) => (
                    <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-foreground">
                        <div className="flex items-center gap-2">
                          <TicketPercent className="h-4 w-4 text-primary" />
                          <span>{c.code}</span>
                        </div>
                        {c.description && (
                          <p className="text-xs text-muted-foreground font-sans">
                            {c.description}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-primary">
                        {c.discountType === 'percentage'
                          ? `${c.discountValue}%`
                          : formatVnd(Number(c.discountValue))}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {formatVnd(Number(c.minOrderAmount || 0))}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {new Date(c.validFrom).toLocaleDateString('vi-VN')} -{' '}
                        {new Date(c.validUntil).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <Badge variant="outline">
                          {c.usedCount || 0} / {c.usageLimit ?? '∞'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          title="Xoá mã"
                          disabled={deleteMutation.isPending}
                          onClick={() => {
                            if (confirm(`Bạn có chắc muốn xoá mã coupon "${c.code}"?`)) {
                              deleteMutation.mutate(c.id);
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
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

      {/* Dialog Create */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Tạo mã giảm giá mới</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
            className="space-y-4 pt-2"
          >
            <div className="space-y-2">
              <Label htmlFor="couponCode">Mã code *</Label>
              <Input
                id="couponCode"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="SALE2026, FREESHIP..."
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dtype">Loại giảm</Label>
                <select
                  id="dtype"
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
                  value={formData.discountType}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      discountType: e.target.value as 'percentage' | 'fixed_amount',
                    })
                  }
                >
                  <option value="percentage">Phần trăm (%)</option>
                  <option value="fixed_amount">Số tiền cố định (VNĐ)</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="dval">Giá trị giảm *</Label>
                <Input
                  id="dval"
                  type="number"
                  min="1"
                  value={formData.discountValue}
                  onChange={(e) =>
                    setFormData({ ...formData, discountValue: Number(e.target.value) })
                  }
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="minOrder">Đơn tối thiểu (VNĐ)</Label>
                <Input
                  id="minOrder"
                  type="number"
                  min="0"
                  value={formData.minOrderAmount}
                  onChange={(e) =>
                    setFormData({ ...formData, minOrderAmount: Number(e.target.value) })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="limit">Giới hạn lượt dùng</Label>
                <Input
                  id="limit"
                  type="number"
                  min="1"
                  value={formData.usageLimit}
                  onChange={(e) =>
                    setFormData({ ...formData, usageLimit: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="from">Hiệu lực từ</Label>
                <Input
                  id="from"
                  type="date"
                  value={formData.validFrom}
                  onChange={(e) => setFormData({ ...formData, validFrom: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="to">Đến hết ngày</Label>
                <Input
                  id="to"
                  type="date"
                  value={formData.validUntil}
                  onChange={(e) => setFormData({ ...formData, validUntil: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
              >
                Huỷ
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Đang tạo...' : 'Tạo mã'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

