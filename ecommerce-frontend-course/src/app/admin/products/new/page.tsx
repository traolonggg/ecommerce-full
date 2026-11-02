import { ProductForm } from '@/components/admin/products/product-form';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default function AdminNewProductPage() {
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
            Thêm sản phẩm mới
          </h2>
          <p className="text-sm text-muted-foreground">
            Điền thông tin và giá bán để mở bán sản phẩm mới
          </p>
        </div>
      </div>

      <ProductForm isEdit={false} />
    </div>
  );
}

