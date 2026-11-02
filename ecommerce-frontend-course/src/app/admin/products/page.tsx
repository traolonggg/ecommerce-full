'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { Plus, Search, Trash2, Edit, ExternalLink, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { productService } from '@/services/product.services';
import type { Product } from '@/types/api.types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function AdminProductsPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'products', page, searchTerm],
    queryFn: () =>
      productService.searchProducts({
        page,
        limit: 10,
        query: searchTerm.trim() || undefined,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => productService.deleteProduct(id),
    onSuccess: () => {
      toast.success('Đã xoá sản phẩm');
      queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Không thể xoá sản phẩm');
    },
  });

  const products = data?.products || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / 10) || 1;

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
            Quản lý sản phẩm
          </h2>
          <p className="text-sm text-muted-foreground">
            Danh sách tất cả sản phẩm đang có trong hệ thống ({total} sản phẩm)
          </p>
        </div>
        <Button asChild className="gap-2">
          <Link href="/admin/products/new">
            <Plus className="h-4 w-4" /> Thêm sản phẩm
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Tìm theo tên sản phẩm..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-16 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : products.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">
              Không tìm thấy sản phẩm nào
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-muted/50 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-4 py-3">Sản phẩm</th>
                    <th className="px-4 py-3">Danh mục</th>
                    <th className="px-4 py-3">Giá</th>
                    <th className="px-4 py-3">Kho</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {products.map((p: Product) => (
                    <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium flex items-center gap-3">
                        <Avatar className="h-10 w-10 rounded-md border border-border">
                          <AvatarImage src={p.imageUrl} alt={p.name} />
                          <AvatarFallback className="rounded-md">
                            {p.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-semibold text-foreground line-clamp-1">
                            {p.name}
                          </p>
                          <p className="text-xs text-muted-foreground">SKU: {p.sku || `#${p.id}`}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {p.categoryName || 'Chung'}
                      </td>
                      <td className="px-4 py-3 font-semibold text-foreground">
                        {formatVnd(p.price)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-medium ${
                            p.stockQuantity <= 5
                              ? 'text-destructive'
                              : 'text-muted-foreground'
                          }`}
                        >
                          {p.stockQuantity}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {p.isActive ? (
                          <Badge variant="outline" className="text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200">
                            Đang bán
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Ẩn</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            title="Xem chi tiết trên sàn"
                          >
                            <Link href={`/product/${p.id}`} target="_blank">
                              <ExternalLink className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                            title="Chỉnh sửa"
                          >
                            <Link href={`/admin/products/${p.id}`}>
                              <Edit className="h-4 w-4" />
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            title="Xoá"
                            disabled={deleteMutation.isPending}
                            onClick={() => {
                              if (confirm(`Bạn có chắc muốn xoá sản phẩm "${p.name}"?`)) {
                                deleteMutation.mutate(p.id);
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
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
    </div>
  );
}

