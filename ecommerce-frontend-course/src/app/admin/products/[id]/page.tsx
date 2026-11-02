'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ProductForm } from '@/components/admin/products/product-form';
import { productService } from '@/services/product.services';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Loader2 } from 'lucide-react';

export default function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const productId = parseInt(id, 10);

  const { data: product, isLoading, error } = useQuery({
    queryKey: ['admin', 'product', productId],
    queryFn: () => productService.getProductById(productId),
    enabled: !Number.isNaN(productId),
  });

  if (isLoading) {
    return (
      <div className="h-96 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-destructive font-medium">Không tìm thấy sản phẩm</p>
        <Button asChild variant="outline">
          <Link href="/admin/products">Quay lại danh sách</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="icon" className="h-8 w-8">
          <Link href="/admin/products">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Chỉnh sửa sản phẩm
          </h2>
          <p className="text-sm text-muted-foreground">
            Cập nhật chi tiết, giá và tồn kho của sản phẩm #{product.id}
          </p>
        </div>
      </div>

      <ProductForm initialData={product} isEdit={true} />
    </div>
  );
}

