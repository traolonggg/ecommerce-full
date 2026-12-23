import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Wishlist } from './entities/wishlist.entity';
import { Product } from '../product/entities/product.entity';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class WishlistService {
    constructor(
        @InjectRepository(Wishlist)
        private readonly wishlistRepository: Repository<Wishlist>,
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
        private readonly supabaseService: SupabaseService,
    ) {}

    async getWishlist(userId: string): Promise<Wishlist[]> {
        const items = await this.wishlistRepository.find({
            where: { userId },
            relations: ['product', 'product.images'],
            order: { createdAt: 'DESC' },
        });

        // `ProductImage.imageUrl` is persisted as a bare Supabase storage
        // path (see `toStoragePath` usage at write time), same
        // representation other read paths (e.g. `findOneDetailed`,
        // `ProductService` listings) already resolve via `toPublicUrl`.
        // Without this, `next/image`'s `src` receives a bare path like
        // `product-2/foo.jpg` and throws `Failed to construct 'URL': Invalid URL`.
        for (const item of items) {
            if (item.product?.images?.length) {
                for (const img of item.product.images) {
                    img.imageUrl = this.supabaseService.toPublicUrl(
                        img.imageUrl,
                    );
                }
            }
        }

        return items;
    }

    async addToWishlist(userId: string, productId: number): Promise<Wishlist> {
        const product = await this.productRepository.findOne({
            where: { id: productId },
        });
        if (!product) {
            throw new NotFoundException('Sản phẩm không tồn tại');
        }

        const existing = await this.wishlistRepository.findOne({
            where: { userId, productId },
        });
        if (existing) {
            return existing;
        }

        const item = this.wishlistRepository.create({
            userId,
            productId,
        });

        return this.wishlistRepository.save(item);
    }

    async removeFromWishlist(
        userId: string,
        productId: number,
    ): Promise<{ success: boolean }> {
        const result = await this.wishlistRepository.delete({
            userId,
            productId,
        });

        return { success: (result.affected ?? 0) > 0 };
    }

    async isInWishlist(userId: string, productId: number): Promise<boolean> {
        const item = await this.wishlistRepository.findOne({
            where: { userId, productId },
        });
        return Boolean(item);
    }
}

