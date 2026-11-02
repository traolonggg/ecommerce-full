import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Wishlist } from './entities/wishlist.entity';
import { Product } from '../product/entities/product.entity';

@Injectable()
export class WishlistService {
    constructor(
        @InjectRepository(Wishlist)
        private readonly wishlistRepository: Repository<Wishlist>,
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
    ) {}

    async getWishlist(userId: string): Promise<Wishlist[]> {
        return this.wishlistRepository.find({
            where: { userId },
            relations: ['product', 'product.images'],
            order: { createdAt: 'DESC' },
        });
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

