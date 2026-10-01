import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProductAttribute } from "@/types/api.types";

interface ProductSpecsCardProps {
  attributes: ProductAttribute[];
  sku: string;
  categoryName: string;
  stock: number;
  isActive: boolean;
  labels: {
    specs: string; sku: string; category: string;
    stock: string; status: string; active: string; inactive: string;
  };
}

export function ProductSpecsCard({ attributes, sku, categoryName, stock, isActive, labels }: ProductSpecsCardProps) {
  return (
    <Card className="mt-6">
      <CardContent className="p-4 sm:p-6">
        <h2 className="text-xl font-bold text-foreground mb-4">{labels.specs}</h2>
        {attributes.length > 0 && (
          <div className="mb-6 space-y-0 border-b border-border pb-4">
            {attributes.map((a) => (
              <div key={a.id} className="flex flex-col gap-0.5 border-b border-border/60 py-2.5 last:border-b-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <span className="text-muted-foreground text-sm shrink-0">
                  {a.group && <><span className="text-xs font-medium text-foreground/80">{a.group}</span><span className="mx-1 text-muted-foreground/60">·</span></>}
                  <span>{a.key}</span>
                </span>
                <span className="font-medium text-sm text-foreground break-words sm:text-right sm:max-w-[55%]">{a.value}</span>
              </div>
            ))}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { label: labels.sku, value: sku },
            { label: labels.category, value: categoryName },
            { label: labels.stock, value: String(stock) },
          ].map(({ label, value }) => (
            <div key={label} className="flex flex-col gap-1 py-2 border-b sm:flex-row sm:items-center sm:justify-between">
              <span className="text-muted-foreground">{label}</span>
              <span className="font-medium break-words sm:text-right">{value}</span>
            </div>
          ))}
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between py-2 border-b">
            <span className="text-muted-foreground">{labels.status}</span>
            <Badge variant={isActive ? "default" : "secondary"}>{isActive ? labels.active : labels.inactive}</Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
