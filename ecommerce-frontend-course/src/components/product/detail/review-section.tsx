'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Star, MessageSquarePlus, CheckCircle2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

import { reviewService } from '@/services/review.services';
import { useAuthSession } from '@/hooks/use-auth';
import type { ProductReview } from '@/types/api.types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface ReviewSectionProps {
  productId: number;
}

export function ReviewSection({ productId }: ReviewSectionProps) {
  const queryClient = useQueryClient();
  const { data: session } = useAuthSession();
  const [currentPage, setCurrentPage] = useState(1);
  const [filterRating, setFilterRating] = useState<number | undefined>(undefined);

  // Review Form state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formRating, setFormRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');

  // Fetch reviews query
  const { data, isLoading } = useQuery({
    queryKey: ['reviews', productId, currentPage, filterRating],
    queryFn: () =>
      reviewService.getReviews(productId, {
        page: currentPage,
        limit: 5,
        rating: filterRating,
      }),
  });

  // Create review mutation
  const createMutation = useMutation({
    mutationFn: (newReview: { rating: number; comment?: string }) =>
      reviewService.createReview(productId, newReview),
    onSuccess: () => {
      toast.success('Đánh giá của bạn đã được gửi thành công!');
      setIsDialogOpen(false);
      setComment('');
      setFormRating(5);
      queryClient.invalidateQueries({ queryKey: ['reviews', productId] });
      queryClient.invalidateQueries({ queryKey: ['product', productId] });
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        'Không thể gửi đánh giá. Vui lòng thử lại sau.';
      toast.error(typeof msg === 'string' ? msg : JSON.stringify(msg));
    },
  });

  // Delete review mutation
  const deleteMutation = useMutation({
    mutationFn: (reviewId: number) => reviewService.deleteReview(productId, reviewId),
    onSuccess: () => {
      toast.success('Đã xoá đánh giá');
      queryClient.invalidateQueries({ queryKey: ['reviews', productId] });
      queryClient.invalidateQueries({ queryKey: ['product', productId] });
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.message || 'Không thể xoá đánh giá.';
      toast.error(msg);
    },
  });

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.isAuthenticated) {
      toast.error('Vui lòng đăng nhập để gửi đánh giá.');
      return;
    }
    createMutation.mutate({
      rating: formRating,
      comment: comment.trim() || undefined,
    });
  };

  const reviews = data?.items || [];
  const total = data?.totalItems || 0;
  const ratingAverage = Number(data?.ratingAverage || 0).toFixed(1);
  const distribution = data?.ratingDistribution || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const totalPages = data?.totalPages || 1;

  return (
    <div className="space-y-8">
      {/* Overview & Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center bg-muted/30 p-6 rounded-xl border border-border">
        {/* Rating Average */}
        <div className="md:col-span-4 flex flex-col items-center justify-center text-center space-y-2 border-b md:border-b-0 md:border-r border-border pb-6 md:pb-0">
          <div className="text-5xl font-black text-foreground tracking-tight">
            {ratingAverage}
            <span className="text-2xl font-normal text-muted-foreground">/5</span>
          </div>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-5 w-5 ${
                  star <= Math.round(Number(ratingAverage))
                    ? 'text-amber-400 fill-amber-400'
                    : 'text-muted-foreground/30'
                }`}
              />
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            Dựa trên {total} lượt đánh giá
          </p>

          <div className="pt-2">
            {session?.isAuthenticated ? (
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2">
                    <MessageSquarePlus className="h-4 w-4" />
                    Viết đánh giá
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[480px]">
                  <DialogHeader>
                    <DialogTitle>Đánh giá sản phẩm</DialogTitle>
                    <DialogDescription>
                      Chia sẻ trải nghiệm thực tế của bạn với sản phẩm này để giúp cộng đồng mua sắm tốt hơn.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleSubmitReview} className="space-y-4 pt-2">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <span className="text-sm font-medium">Bạn đánh giá sản phẩm này thế nào?</span>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => {
                          const isFilled = (hoverRating ?? formRating) >= star;
                          return (
                            <button
                              key={star}
                              type="button"
                              className="p-1 hover:scale-110 transition-transform"
                              onMouseEnter={() => setHoverRating(star)}
                              onMouseLeave={() => setHoverRating(null)}
                              onClick={() => setFormRating(star)}
                            >
                              <Star
                                className={`h-8 w-8 ${
                                  isFilled
                                    ? 'text-amber-400 fill-amber-400'
                                    : 'text-muted-foreground/30'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {formRating === 5 && 'Tuyệt vời'}
                        {formRating === 4 && 'Hài lòng'}
                        {formRating === 3 && 'Bình thường'}
                        {formRating === 2 && 'Không hài lòng'}
                        {formRating === 1 && 'Rất tệ'}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Nhận xét chi tiết</label>
                      <Textarea
                        placeholder="Chất lượng sản phẩm, đóng gói, trải nghiệm sử dụng..."
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        rows={4}
                      />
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
                        {createMutation.isPending ? 'Đang gửi...' : 'Gửi đánh giá'}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            ) : (
              <Button asChild variant="outline" className="gap-2">
                <Link href="/auth/sign-in">
                  <MessageSquarePlus className="h-4 w-4" />
                  Đăng nhập để đánh giá
                </Link>
              </Button>
            )}
          </div>
        </div>

        {/* Rating Breakdown Bars */}
        <div className="md:col-span-8 space-y-2">
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = distribution[stars] || 0;
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <div key={stars} className="flex items-center gap-3 text-sm">
                <div className="flex items-center gap-1 w-12 text-muted-foreground font-medium">
                  <span>{stars}</span>
                  <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
                </div>
                <Progress value={pct} className="h-2 flex-1" />
                <div className="w-16 text-right text-xs text-muted-foreground">
                  {count} ({pct}%)
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        <span className="text-sm font-medium mr-2">Lọc theo:</span>
        <Button
          size="sm"
          variant={filterRating === undefined ? 'default' : 'outline'}
          onClick={() => {
            setFilterRating(undefined);
            setCurrentPage(1);
          }}
        >
          Tất cả ({total})
        </Button>
        {[5, 4, 3, 2, 1].map((s) => (
          <Button
            key={s}
            size="sm"
            variant={filterRating === s ? 'default' : 'outline'}
            onClick={() => {
              setFilterRating(s);
              setCurrentPage(1);
            }}
          >
            {s} sao ({distribution[s] || 0})
          </Button>
        ))}
      </div>

      {/* Reviews List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">
            Đang tải đánh giá...
          </div>
        ) : reviews.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground border border-dashed rounded-lg">
            Chưa có đánh giá nào {filterRating ? `cho ${filterRating} sao` : ''}.
          </div>
        ) : (
          reviews.map((rev: ProductReview) => (
            <div
              key={rev.id}
              className="p-5 rounded-lg border border-border bg-card space-y-3"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={rev.user?.image || undefined} />
                    <AvatarFallback>
                      {(rev.user?.name || 'U').charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground text-sm">
                        {rev.user?.name || 'Khách hàng ẩn danh'}
                      </span>
                      {rev.isVerifiedPurchase && (
                        <Badge
                          variant="secondary"
                          className="text-[11px] px-1.5 py-0 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 gap-1"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Đã mua hàng
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <div className="flex">
                        {[1, 2, 3, 4, 5].map((st) => (
                          <Star
                            key={st}
                            className={`h-3.5 w-3.5 ${
                              st <= rev.rating
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-muted-foreground/30'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {new Date(rev.createdAt).toLocaleDateString('vi-VN', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Owner/Admin Delete Action */}
                {(session?.user?.id === rev.userId || session?.user?.role === 'admin') && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    title="Xoá đánh giá"
                    disabled={deleteMutation.isPending}
                    onClick={() => {
                      if (confirm('Bạn có chắc chắn muốn xoá đánh giá này?')) {
                        deleteMutation.mutate(rev.id);
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>

              {rev.comment && (
                <p className="text-sm text-foreground/90 whitespace-pre-line leading-relaxed pl-13">
                  {rev.comment}
                </p>
              )}
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          >
            Trang trước
          </Button>
          <span className="text-sm text-muted-foreground px-2">
            Trang {currentPage} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
          >
            Trang sau
          </Button>
        </div>
      )}
    </div>
  );
}

