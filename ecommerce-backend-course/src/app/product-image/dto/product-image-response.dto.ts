export class ProductImageResponseDto {
    id: number;
    productId: number;
    variantId?: number;
    imageUrl: string;
    altText?: string;
    displayOrder: number;
    isPrimary: boolean;
    createdAt: Date;
}
