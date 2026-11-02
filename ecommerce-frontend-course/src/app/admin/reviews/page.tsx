'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Star, Trash2, CheckCircle, Loader2, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

import { reviewService } from '@/services/review.services';
import { productService } from '@/services/product.services';
import type { ProductReview, Product } from '@/types/api.types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export default function AdminReviewsPage() {
  const queryClient = useQueryClient();
  const [selectedProductId, setSelectedProductId] = useState<number | undefined>(undefined);
  const [page, setPage] = useState(1);

  // Lấy danh sách sản phẩm để lọc review theo sản phẩm
  const { data: productsData } = useQuery({
    queryKey: ['admin', 'products-for-reviews'],
    queryFn: () => productService.searchProducts({ page: 1, limit: 50 }),
  });

  const products = productsData?.products || [];
  const activeProductId = selectedProductId || (products.length > 0 ? products[0].id : 1);

  const { data: reviewsData, isLoading } = useQuery({
    queryKey: ['admin', 'reviews', activeProductId, page],
    queryFn: () => reviewService.getReviews(activeProductId, { page, limit: 10 }),
    enabled: Boolean(activeProductId),
  });

  const deleteMutation = useMutation({
    mutationFn: (reviewId: number) =>
      reviewService.deleteReview(activeProductId, reviewId),
    onSuccess: () => {
      toast.success('Đã xoá đánh giá');
      queryClient.invalidateQueries({ queryKey: ['admin', 'reviews'] });
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Không thể xoá đánh giá');
    },
  });

  const reviews = reviewsData?.items || [];
  const total = reviewsData?.totalItems || 0;
  const totalPages = reviewsData?.totalPages || 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Quản lý đánh giá sản phẩm
          </h2>
          <p className="text-sm text-muted-foreground">
            Kiểm duyệt và quản lý các lượt nhận xét từ khách hàng
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <CardTitle>Chọn sản phẩm kiểm duyệt</CardTitle>
            <div className="w-full sm:w-80">
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm"
                value={activeProductId}
                onChange={(e) => {
                  setSelectedProductId(Number(e.target.value));
                  setPage(1);
                }}
              >
                {products.map((p: Product) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.reviewCount} đánh giá)
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-16 flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : reviews.length === 0 ? (
            <div className="py-16 text-center text-muted-foreground">
              Sản phẩm này chưa có đánh giá nào
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-muted/50 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="px-4 py-3">Khách hàng</th>
                    <th className="px-4 py-3">Sao</th>
                    <th className="px-4 py-3">Nội dung nhận xét</th>
                    <th className="px-4 py-3">Xác thực mua</th>
                    <th className="px-4 py-3">Ngày gửi</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {reviews.map((rev: ProductReview) => (
                    <tr key={rev.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={rev.user?.image || undefined} />
                          <AvatarFallback>
                            {(rev.user?.name || 'U').charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <span>{rev.user?.name || 'Ẩn danh'}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 font-bold text-amber-500">
                          <span>{rev.rating}</span>
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                        </div>
                      </td>
                      <td className="px-4 py-3 max-w-xs sm:max-w-md">
                        <p className="text-sm text-foreground line-clamp-2">
                          {rev.comment || <span className="italic text-muted-foreground">Không có nhận xét viết</span>}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {rev.isVerifiedPurchase ? (
                          <Badge variant="outline" className="text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 gap-1 text-[11px]">
                            <CheckCircle className="h-3 w-3" /> Đã mua hàng
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="text-[11px]">Chưa mua</Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {new Date(rev.createdAt).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          title="Xoá vi phạm"
                          disabled={deleteMutation.isPending}
                          onClick={() => {
                            if (confirm('Bạn có chắc muốn xoá đánh giá này?')) {
                              deleteMutation.mutate(rev.id);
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
    </div>
  );
}

