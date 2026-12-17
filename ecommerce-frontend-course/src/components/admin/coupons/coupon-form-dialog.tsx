'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dices } from 'lucide-react';
import { toast } from 'sonner';

import { adminService, type CouponItem } from '@/services/admin.services';
import { apiErrorMessage, generateRandomCode } from '@/lib/admin/admin-utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const toDateInput = (d: Date | string) => new Date(d).toISOString().split('T')[0];

const defaultForm = () => ({
  code: '',
  description: '',
  discountType: 'percentage' as CouponItem['discountType'],
  discountValue: 10,
  minOrderAmount: 0,
  maxDiscountAmount: 0,
  usageLimit: 100,
  validFrom: toDateInput(new Date()),
  validUntil: toDateInput(new Date(Date.now() + 30 * 86400000)),
  isActive: true,
});

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coupon?: CouponItem | null;
}

export function CouponFormDialog({ open, onOpenChange, coupon }: Props) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(defaultForm);
  const [prefix, setPrefix] = useState('');

  // Nạp lại dữ liệu mỗi lần mở dialog
  useEffect(() => {
    if (!open) return;
    setForm(
      coupon
        ? {
            code: coupon.code,
            description: coupon.description ?? '',
            discountType: coupon.discountType,
            discountValue: Number(coupon.discountValue),
            minOrderAmount: Number(coupon.minOrderAmount ?? 0),
            maxDiscountAmount: Number(coupon.maxDiscountAmount ?? 0),
            usageLimit: Number(coupon.usageLimit ?? 0),
            validFrom: toDateInput(coupon.validFrom),
            validUntil: toDateInput(coupon.validUntil),
            isActive: coupon.isActive,
          }
        : defaultForm(),
    );
  }, [open, coupon]);

  const set = <K extends keyof ReturnType<typeof defaultForm>>(
    key: K,
    value: ReturnType<typeof defaultForm>[K],
  ) => setForm((f) => ({ ...f, [key]: value }));

  const mutation = useMutation({
    mutationFn: () => {
      const payload: Partial<CouponItem> = {
        code: form.code.toUpperCase().trim(),
        description: form.description.trim() || undefined,
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount) || 0,
        maxDiscountAmount: Number(form.maxDiscountAmount) || null,
        usageLimit: Number(form.usageLimit) || null,
        validFrom: new Date(`${form.validFrom}T00:00:00`).toISOString(),
        validUntil: new Date(`${form.validUntil}T23:59:59`).toISOString(),
        isActive: form.isActive,
      };
      return coupon
        ? adminService.updateCoupon(coupon.id, payload)
        : adminService.createCoupon(payload);
    },
    onSuccess: () => {
      toast.success(coupon ? 'Đã cập nhật mã giảm giá' : 'Đã tạo mã giảm giá mới');
      onOpenChange(false);
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Không thể lưu mã giảm giá')),
  });

  const validate = () => {
    if (!form.code.trim()) return 'Vui lòng nhập mã code';
    if (form.discountValue <= 0) return 'Giá trị giảm phải lớn hơn 0';
    if (form.discountType === 'percentage' && form.discountValue > 100)
      return 'Phần trăm giảm không được vượt quá 100%';
    if (form.validUntil < form.validFrom) return 'Ngày kết thúc phải sau ngày bắt đầu';
    return null;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{coupon ? `Sửa mã ${coupon.code}` : 'Tạo mã giảm giá mới'}</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const error = validate();
            if (error) return toast.error(error);
            mutation.mutate();
          }}
          className="space-y-4 pt-2"
        >
          <div className="space-y-2">
            <Label htmlFor="couponCode">Mã code *</Label>
            <div className="flex gap-2">
              <Input
                id="couponCode"
                value={form.code}
                onChange={(e) => set('code', e.target.value.toUpperCase().replace(/\s/g, ''))}
                placeholder="SALE2026"
                className="font-mono"
                maxLength={64}
                required
              />
              <Input
                aria-label="Tiền tố mã"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                placeholder="Tiền tố"
                className="w-24 font-mono"
                maxLength={10}
              />
              <Button
                type="button"
                variant="outline"
                className="gap-1.5 shrink-0"
                onClick={() => set('code', generateRandomCode(8, prefix))}
              >
                <Dices className="h-4 w-4" /> Ngẫu nhiên
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="couponDesc">Mô tả</Label>
            <Input
              id="couponDesc"
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              placeholder="Giảm 10% cho đơn từ 500k"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dtype">Loại giảm</Label>
              <select
                id="dtype"
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
                value={form.discountType}
                onChange={(e) => set('discountType', e.target.value as CouponItem['discountType'])}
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
                min={1}
                max={form.discountType === 'percentage' ? 100 : undefined}
                value={form.discountValue}
                onChange={(e) => set('discountValue', Number(e.target.value))}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="minOrder">Đơn tối thiểu</Label>
              <Input
                id="minOrder"
                type="number"
                min={0}
                value={form.minOrderAmount}
                onChange={(e) => set('minOrderAmount', Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="maxDiscount">Giảm tối đa</Label>
              <Input
                id="maxDiscount"
                type="number"
                min={0}
                value={form.maxDiscountAmount}
                onChange={(e) => set('maxDiscountAmount', Number(e.target.value))}
                disabled={form.discountType === 'fixed_amount'}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="limit">Lượt dùng</Label>
              <Input
                id="limit"
                type="number"
                min={0}
                value={form.usageLimit}
                onChange={(e) => set('usageLimit', Number(e.target.value))}
              />
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground -mt-2">Để 0 nghĩa là không giới hạn.</p>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="from">Hiệu lực từ</Label>
              <Input id="from" type="date" value={form.validFrom} onChange={(e) => set('validFrom', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="to">Đến hết ngày</Label>
              <Input id="to" type="date" value={form.validUntil} onChange={(e) => set('validUntil', e.target.value)} />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
            <Label htmlFor="couponActive">Kích hoạt</Label>
            <Switch id="couponActive" checked={form.isActive} onCheckedChange={(v) => set('isActive', v)} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Huỷ
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Đang lưu...' : coupon ? 'Cập nhật' : 'Tạo mã'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
