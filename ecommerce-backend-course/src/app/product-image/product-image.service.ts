import { Injectable } from '@nestjs/common';
import { apiNotFound } from '../../shared/helpers/api-i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductImage } from '../product-image/entities/product-image.entity';
import { CreateProductImageDto } from './dto/create-product-image.dto';
import { UpdateProductImageDto } from './dto/update-product-image.dto';
import { ProductImageResponseDto } from './dto/product-image-response.dto';
import { SupabaseService } from '../supabase/supabase.service';
import { UploadedFileDto } from './dto/upload-files-response.dto';

@Injectable()
export class ProductImageService {
    constructor(
        @InjectRepository(ProductImage)
        private readonly productImageRepository: Repository<ProductImage>,
        private readonly supabaseService: SupabaseService,
    ) {}

    private toResponseDto(image: ProductImage): ProductImageResponseDto {
        return {
            id: image.id,
            productId: image.productId,
            variantId: image.variantId,
            imageUrl: this.supabaseService.toPublicUrl(image.imageUrl),
            altText: image.altText,
            displayOrder: image.displayOrder,
            isPrimary: image.isPrimary,
            createdAt: image.createdAt,
        };
    }

    async create(
        createProductImageDto: CreateProductImageDto,
    ): Promise<ProductImageResponseDto> {
        const productImage = this.productImageRepository.create({
            ...createProductImageDto,
            imageUrl: this.supabaseService.toStoragePath(
                createProductImageDto.imageUrl,
            ),
        });
        const savedProductImage =
            await this.productImageRepository.save(productImage);

        return this.toResponseDto(savedProductImage);
    }

    async findAll(): Promise<ProductImageResponseDto[]> {
        const productImages = await this.productImageRepository.find({
            order: { displayOrder: 'ASC', createdAt: 'DESC' },
        });

        return productImages.map((image) => this.toResponseDto(image));
    }

    async findByProductId(
        productId: number,
    ): Promise<ProductImageResponseDto[]> {
        const productImages = await this.productImageRepository.find({
            where: { productId },
            order: { displayOrder: 'ASC', createdAt: 'DESC' },
        });

        return productImages.map((image) => this.toResponseDto(image));
    }

    async findOne(id: number): Promise<ProductImageResponseDto> {
        const productImage = await this.productImageRepository.findOne({
            where: { id },
        });

        if (!productImage) {
            apiNotFound('errors.product.imageNotFoundById', { id });
        }

        return this.toResponseDto(productImage);
    }

    async update(
        id: number,
        updateProductImageDto: UpdateProductImageDto,
    ): Promise<ProductImageResponseDto> {
        const productImage = await this.productImageRepository.findOne({
            where: { id },
        });

        if (!productImage) {
            apiNotFound('errors.product.imageNotFoundById', { id });
        }

        if (updateProductImageDto.isPrimary === true) {
            await this.productImageRepository.update(
                { productId: productImage.productId, isPrimary: true },
                { isPrimary: false },
            );
        }

        const payload = { ...updateProductImageDto };
        if (payload.imageUrl !== undefined) {
            payload.imageUrl = this.supabaseService.toStoragePath(
                payload.imageUrl,
            );
        }

        Object.assign(productImage, payload);
        const updatedProductImage =
            await this.productImageRepository.save(productImage);

        return this.toResponseDto(updatedProductImage);
    }

    async remove(id: number): Promise<void> {
        const productImage = await this.productImageRepository.findOne({
            where: { id },
        });

        if (!productImage) {
            apiNotFound('errors.product.imageNotFoundById', { id });
        }

        await this.productImageRepository.remove(productImage);
    }

    async setPrimaryImage(id: number): Promise<ProductImageResponseDto> {
        const productImage = await this.productImageRepository.findOne({
            where: { id },
        });

        if (!productImage) {
            apiNotFound('errors.product.imageNotFoundById', { id });
        }

        await this.productImageRepository.update(
            { productId: productImage.productId, isPrimary: true },
            { isPrimary: false },
        );

        productImage.isPrimary = true;
        const updatedProductImage =
            await this.productImageRepository.save(productImage);

        return this.toResponseDto(updatedProductImage);
    }

    async uploadFiles(
        files: Array<{
            originalname: string;
            buffer: Buffer;
            mimetype: string;
            size: number;
        }>,
        productId?: number,
    ): Promise<UploadedFileDto[]> {
        const bucket = this.supabaseService.getBucketName();
        const uploadPromises = files.map(async (file) => {
            const uniqueSuffix =
                Date.now() + '-' + Math.round(Math.random() * 1e9);
            const fileExtension = file.originalname.split('.').pop();
            const fileName = `product-${uniqueSuffix}.${fileExtension}`;
            const filePath = productId
                ? `product-${productId}/${fileName}`
                : fileName;

            const { error } = await this.supabaseService.uploadFile(
                bucket,
                filePath,
                file.buffer,
                file.mimetype,
            );

            if (error) {
                throw new Error(
                    `Error uploading file ${file.originalname}: ${error.message}`,
                );
            }

            return {
                originalName: file.originalname,
                filename: fileName,
                path: filePath,
                publicUrl: this.supabaseService.toPublicUrl(filePath),
                size: file.size,
                mimetype: file.mimetype,
            };
        });

        return Promise.all(uploadPromises);
    }

    async createProductImageFromUpload(
        productId: number,
        uploadedFile: UploadedFileDto,
        altText?: string,
        displayOrder?: number,
        isPrimary?: boolean,
        idempotencyKey?: string,
    ): Promise<ProductImageResponseDto> {
        if (idempotencyKey) {
            const existingProductImage =
                await this.productImageRepository.findOne({
                    where: { productId, idempotencyKey },
                });

            if (existingProductImage) {
                return this.toResponseDto(existingProductImage);
            }
        }

        if (isPrimary) {
            await this.productImageRepository.update(
                { productId, isPrimary: true },
                { isPrimary: false },
            );
        }

        const productImage = this.productImageRepository.create({
            productId,
            variantId: null,
            imageUrl: uploadedFile.path,
            altText: altText || uploadedFile.originalName,
            displayOrder: displayOrder || 0,
            isPrimary: isPrimary || false,
            idempotencyKey: idempotencyKey || null,
        });

        const savedProductImage =
            await this.productImageRepository.save(productImage);

        return this.toResponseDto(savedProductImage);
    }

    async deleteFileFromStorage(filePath: string): Promise<void> {
        const bucket = this.supabaseService.getBucketName();
        const storagePath = this.supabaseService.toStoragePath(filePath);
        const { error } = await this.supabaseService.deleteFile(
            bucket,
            storagePath,
        );

        if (error) {
            throw new Error(`Lỗi xóa file từ storage: ${error.message}`);
        }
    }
}
