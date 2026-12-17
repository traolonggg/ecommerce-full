'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Settings, Save, RefreshCw, Loader2, Store, Bell, Shield, Mail } from 'lucide-react';
import { toast } from 'sonner';

import axiosInstance from '@/lib/api/axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();

  const { data: serverSettings = [], isLoading } = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: async () => {
      const res = await axiosInstance.get<Array<{ id: number; key: string; value: string }>>('/dashboard/settings');
      return res || [];
    },
  });

  const [formValues, setFormValues] = useState<Record<string, string>>({
    store_name: 'Antigravity Store',
    contact_email: 'support@antigravity.vn',
    support_phone: '1900 6868',
    shipping_default_fee: '30000',
    free_shipping_threshold: '500000',
    system_maintenance: 'false',
  });

  // Đồng bộ cài đặt từ server khi tải xong
  const settingsMap = serverSettings.reduce((acc, curr) => {
    acc[curr.key] = curr.value;
    return acc;
  }, {} as Record<string, string>);

  const activeValues = { ...formValues, ...settingsMap };

  const updateMutation = useMutation({
    mutationFn: async (entries: Array<{ key: string; value: string }>) => {
      for (const item of entries) {
        await axiosInstance.get('/dashboard/settings/update', { params: { key: item.key, value: item.value } });
      }
    },
    onSuccess: () => {
      toast.success('Đã lưu cấu hình hệ thống thành công');
      queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Có lỗi xảy ra khi lưu cấu hình');
    },
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const entries = Object.entries(formValues).map(([key, value]) => ({ key, value }));
    updateMutation.mutate(entries);
  };

  const handleChange = (key: string, value: string) => {
    setFormValues((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Settings className="h-6 w-6 text-primary" /> Cài đặt hệ thống
          </h2>
          <p className="text-sm text-muted-foreground">
            Quản lý thông tin chung của sàn thương mại điện tử, cấu hình vận chuyển và chính sách
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="py-20 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Thông tin cửa hàng */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Store className="h-4 w-4 text-primary" /> Thông tin cửa hàng
                </CardTitle>
                <CardDescription>Tên thương hiệu, liên hệ hiển thị cho khách hàng</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="store_name">Tên website / thương hiệu</Label>
                  <Input
                    id="store_name"
                    value={activeValues.store_name}
                    onChange={(e) => handleChange('store_name', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact_email">Email liên hệ hỗ trợ</Label>
                  <Input
                    id="contact_email"
                    type="email"
                    value={activeValues.contact_email}
                    onChange={(e) => handleChange('contact_email', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="support_phone">Hotline hỗ trợ</Label>
                  <Input
                    id="support_phone"
                    value={activeValues.support_phone}
                    onChange={(e) => handleChange('support_phone', e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Vận chuyển & Phí */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" /> Vận chuyển & Giao hàng
                </CardTitle>
                <CardDescription>Thiết lập phí giao hàng mặc định và chính sách ưu đãi</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="shipping_default_fee">Phí ship mặc định (VNĐ)</Label>
                  <Input
                    id="shipping_default_fee"
                    type="number"
                    value={activeValues.shipping_default_fee}
                    onChange={(e) => handleChange('shipping_default_fee', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="free_shipping_threshold">Ngưỡng miễn phí vận chuyển (VNĐ)</Label>
                  <Input
                    id="free_shipping_threshold"
                    type="number"
                    value={activeValues.free_shipping_threshold}
                    onChange={(e) => handleChange('free_shipping_threshold', e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Đơn hàng vượt quá mức này sẽ được tự động miễn phí ship
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => queryClient.invalidateQueries({ queryKey: ['admin', 'settings'] })}
              disabled={updateMutation.isPending}
            >
              <RefreshCw className="h-4 w-4 mr-2" /> Làm mới
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Đang lưu...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" /> Lưu thay đổi
                </>
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
