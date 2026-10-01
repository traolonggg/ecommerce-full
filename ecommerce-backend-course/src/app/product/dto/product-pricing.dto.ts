import { ApiProperty } from '@nestjs/swagger';

export class ProductVariantPricingDto {
    @ApiProperty()
    id: number;

    @ApiProperty()
    price: number;

    @ApiProperty({ nullable: true })
    compareAtPrice: number | null;

    @ApiProperty()
    stockQuantity: number;
}

export class ProductPricingDto {
    @ApiProperty()
    price: number;

    @ApiProperty({ nullable: true })
    compareAtPrice: number | null;

    @ApiProperty()
    stockQuantity: number;

    @ApiProperty({ type: [ProductVariantPricingDto] })
    variantPricing: ProductVariantPricingDto[];
}
