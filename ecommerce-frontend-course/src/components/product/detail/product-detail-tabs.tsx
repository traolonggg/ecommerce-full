import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ReviewSection } from "./review-section";

interface ProductDetailTabsProps {
  productId: number;
  descriptionHtml: string | null;
  reviewCount: number;
  labels: {
    tabDescription: string;
    tabReviews: string;
    tabShipping: string;
    noDescription: string;
    reviewsComingSoon: string;
    shippingInfo: string; shippingInfoDesc: string;
    returnsInfo: string; returnsInfoDesc: string;
  };
}

export function ProductDetailTabs({ productId, descriptionHtml, reviewCount, labels }: ProductDetailTabsProps) {
  return (
    <Card>
      <CardContent className="p-4 sm:p-6">
        <Tabs defaultValue="description" className="w-full">
          <TabsList className="mb-6 grid h-auto w-full grid-cols-1 gap-1 sm:grid-cols-3">
            <TabsTrigger value="description" className="whitespace-normal text-left sm:justify-center">{labels.tabDescription}</TabsTrigger>
            <TabsTrigger value="reviews" className="whitespace-normal text-left sm:justify-center">{labels.tabReviews.replace("{count}", String(reviewCount))}</TabsTrigger>
            <TabsTrigger value="shipping" className="whitespace-normal text-left sm:justify-center">{labels.tabShipping}</TabsTrigger>
          </TabsList>
          <TabsContent value="description" className="space-y-4">
            {descriptionHtml ? (
              <div className="product-description-html" dangerouslySetInnerHTML={{ __html: descriptionHtml }} />
            ) : (
              <p className="text-muted-foreground">{labels.noDescription}</p>
            )}
          </TabsContent>
          <TabsContent value="reviews" className="space-y-4 pt-2">
            <ReviewSection productId={productId} />
          </TabsContent>
          <TabsContent value="shipping" className="space-y-4">
            <div className="space-y-4 text-muted-foreground">
              <div><h3 className="font-semibold text-foreground mb-2">{labels.shippingInfo}</h3><p>{labels.shippingInfoDesc}</p></div>
              <div><h3 className="font-semibold text-foreground mb-2">{labels.returnsInfo}</h3><p>{labels.returnsInfoDesc}</p></div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
