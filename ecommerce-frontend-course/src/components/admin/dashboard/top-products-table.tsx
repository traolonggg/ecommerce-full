import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { TopProductItem } from '@/services/admin.services';

interface TopProductsTableProps {
  products: TopProductItem[];
}

export function TopProductsTable({ products }: TopProductsTableProps) {
  const formatVnd = (val: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(val || 0);
  };

  return (
    <Card className="col-span-1 lg:col-span-12">
      <CardHeader>
        <CardTitle>Top sản phẩm bán chạy</CardTitle>
        <CardDescription>Sản phẩm đạt doanh thu và số lượng bán cao nhất</CardDescription>
      </CardHeader>
      <CardContent>
        {products.length === 0 ? (
          <div className="py-8 text-center text-muted-foreground text-sm">
            Chưa có số liệu sản phẩm bán ra
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase bg-muted/50 text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3">Sản phẩm</th>
                  <th className="px-4 py-3 text-center">Đã bán</th>
                  <th className="px-4 py-3 text-right">Doanh thu thu được</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {products.map((p, idx) => (
                  <tr key={p.id || idx} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-medium flex items-center gap-3">
                      <Avatar className="h-9 w-9 rounded-md border border-border">
                        <AvatarImage src={p.imageUrl} alt={p.name} />
                        <AvatarFallback className="rounded-md">
                          {(p.name || 'P').charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="truncate max-w-xs sm:max-w-md font-semibold text-foreground">
                        {p.name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center text-muted-foreground font-medium">
                      {p.totalSold}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-primary">
                      {formatVnd(p.totalRevenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

