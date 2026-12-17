'use client';

import { useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Loader2, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { productImageService } from '@/services/product-image.services';
import { apiErrorMessage } from '@/lib/admin/admin-utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const MAX_SIZE = 5 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

export function ProductImagesManager({ productId }: { productId?: number }) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const queryKey = ['admin', 'product-images', productId];

  const { data: images = [], isLoading } = useQuery({
    queryKey,
    queryFn: () => productImageService.getByProductId(productId!),
    enabled: Boolean(productId),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey });
    queryClient.invalidateQueries({ queryKey: ['admin', 'product', productId] });
  };

  const uploadMutation = useMutation({
    mutationFn: (files: File[]) =>
      productImageService.uploadAndCreate(productId!, files, {
        isPrimary: images.length === 0,
        displayOrder: images.length,
      }),
    onSuccess: (created) => {
      toast.success(`Đã tải lên ${created.length} ảnh`);
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Không thể tải ảnh lên')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => productImageService.deleteImage(id),
    onSuccess: () => {
      toast.success('Đã xoá ảnh');
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Không thể xoá ảnh')),
  });

  const primaryMutation = useMutation({
    mutationFn: async (id: number) => {
      // Backend chưa có endpoint set-primary nên tự bỏ cờ ảnh cũ
      const current = images.find((img) => img.isPrimary);
      if (current && current.id !== id) {
        await productImageService.updateImage(current.id, { isPrimary: false });
      }
      return productImageService.updateImage(id, { isPrimary: true });
    },
    onSuccess: () => {
      toast.success('Đã đặt làm ảnh đại diện');
      invalidate();
    },
    onError: (err) => toast.error(apiErrorMessage(err, 'Không thể đặt ảnh đại diện')),
  });

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList?.length) return;
    const files = Array.from(fileList);

    const invalid = files.find((f) => !ALLOWED.includes(f.type) || f.size > MAX_SIZE);
    if (invalid) {
      toast.error(`"${invalid.name}" không hợp lệ (chỉ JPEG/PNG/GIF/WebP, mỗi file ≤ 5MB)`);
      return;
    }
    if (files.length > 10) {
      toast.error('Tối đa 10 ảnh mỗi lần tải lên');
      return;
    }
    uploadMutation.mutate(files);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Thư viện ảnh</CardTitle>
        <CardDescription>
          {productId
            ? 'Ảnh đầu tiên được dùng làm ảnh đại diện trên gian hàng'
            : 'Lưu sản phẩm trước, sau đó quay lại để tải ảnh lên'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {productId && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept={ALLOWED.join(',')}
              multiple
              className="hidden"
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <Button
              type="button"
              variant="outline"
              className="w-full gap-2 border-dashed h-20"
              disabled={uploadMutation.isPending}
              onClick={() => inputRef.current?.click()}
            >
              {uploadMutation.isPending ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <ImagePlus className="h-5 w-5" />
              )}
              {uploadMutation.isPending ? 'Đang tải lên...' : 'Chọn ảnh để tải lên'}
            </Button>
          </>
        )}

        {isLoading ? (
          <div className="py-8 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : images.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Chưa có ảnh nào</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {images.map((img) => (
              <div
                key={img.id}
                className="relative group rounded-md overflow-hidden border border-border bg-muted/30 aspect-square"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.imageUrl}
                  alt={img.altText || 'Ảnh sản phẩm'}
                  className="h-full w-full object-cover"
                />
                {img.isPrimary && (
                  <span className="absolute top-1 left-1 rounded bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
                    Đại diện
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 flex justify-end gap-1 bg-black/50 p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {!img.isPrimary && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      className="h-7 w-7"
                      title="Đặt làm ảnh đại diện"
                      aria-label="Đặt làm ảnh đại diện"
                      disabled={primaryMutation.isPending}
                      onClick={() => primaryMutation.mutate(img.id)}
                    >
                      <Star className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon"
                    className="h-7 w-7"
                    title="Xoá ảnh"
                    aria-label="Xoá ảnh"
                    disabled={deleteMutation.isPending}
                    onClick={() => {
                      if (confirm('Xoá ảnh này?')) deleteMutation.mutate(img.id);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
