import {
    Controller,
    Get,
    Post,
    Body,
    Param,
    Delete,
    ParseIntPipe,
    UseInterceptors,
    UploadedFiles,
    HttpStatus,
    HttpCode,
    Put,
    Query,
    Headers,
} from '@nestjs/common';
import {
    ApiBody,
    ApiConsumes,
    ApiCreatedResponse,
    ApiNoContentResponse,
    ApiOkResponse,
    ApiOperation,
    ApiQuery,
    ApiTags,
} from '@nestjs/swagger';
import { ResEx } from '../../swagger/response-examples';
import { FilesInterceptor } from '@nestjs/platform-express';

import { ProductImageService } from './product-image.service';
import { CreateProductImageDto } from './dto/create-product-image.dto';
import { UpdateProductImageDto } from './dto/update-product-image.dto';
import { ProductImageResponseDto } from './dto/product-image-response.dto';
import { UploadFilesResponseDto } from './dto/upload-files-response.dto';
import { UserRole } from 'src/shared/types/enums';
import { RequireRoles } from 'src/core/decorators/roles-with-guard.decorator';

@ApiTags('Ảnh sản phẩm (Product image)')
@Controller('product-image')
export class ProductImageController {
    constructor(private readonly productImageService: ProductImageService) {}

    @Post()
    @ApiOperation({
        summary: 'Tạo bản ghi ảnh sản phẩm',
        operationId: 'product_image_create',
    })
    @ApiCreatedResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.productImage.one },
    })
    @HttpCode(HttpStatus.CREATED)
    @RequireRoles(UserRole.ADMIN)
    async create(
        @Body() createProductImageDto: CreateProductImageDto,
    ): Promise<ProductImageResponseDto> {
        return this.productImageService.create(createProductImageDto);
    }

    @Get()
    @ApiOperation({
        summary: 'Danh sách tất cả ảnh',
        operationId: 'product_image_find_all',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.productImage.list },
    })
    async findAll(): Promise<ProductImageResponseDto[]> {
        return this.productImageService.findAll();
    }

    @Get('product/:productId')
    @ApiOperation({
        summary: 'Ảnh theo productId',
        operationId: 'product_image_find_by_product',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.productImage.list },
    })
    async findByProductId(
        @Param('productId', ParseIntPipe) productId: number,
    ): Promise<ProductImageResponseDto[]> {
        return this.productImageService.findByProductId(productId);
    }

    @Get(':id')
    @ApiOperation({
        summary: 'Chi tiết một ảnh theo id',
        operationId: 'product_image_find_one',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.productImage.one },
    })
    async findOne(
        @Param('id', ParseIntPipe) id: number,
    ): Promise<ProductImageResponseDto> {
        return this.productImageService.findOne(id);
    }

    @Put(':id')
    @ApiOperation({
        summary: 'Cập nhật metadata ảnh',
        operationId: 'product_image_update',
    })
    @ApiOkResponse({
        description: 'Ví dụ phản hồi',
        schema: { example: ResEx.productImage.one },
    })
    @RequireRoles(UserRole.ADMIN)
    async update(
        @Param('id', ParseIntPipe) id: number,
        @Body() updateProductImageDto: UpdateProductImageDto,
    ): Promise<ProductImageResponseDto> {
        return this.productImageService.update(id, updateProductImageDto);
    }

    /* @Patch(':id/set-primary')
    @HttpCode(HttpStatus.OK)
    async setPrimaryImage(
        @Param('id', ParseIntPipe) id: number,
    ): Promise<ProductImageResponseDto> {
        return this.productImageService.setPrimaryImage(id);
    } */

    @Delete(':id')
    @ApiOperation({
        summary: 'Xóa ảnh',
        operationId: 'product_image_remove',
    })
    @ApiNoContentResponse({
        description: 'Xóa thành công — không có body (204)',
    })
    @HttpCode(HttpStatus.NO_CONTENT)
    @RequireRoles(UserRole.ADMIN)
    async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
        return this.productImageService.remove(id);
    }

    @Post('upload')
    @ApiOperation({
        summary: 'Upload nhiều file ảnh (multipart)',
        operationId: 'product_image_upload',
    })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        description:
            'FormData: field `files` (mảng file). Không phải JSON; dùng multipart.',
        schema: {
            type: 'object',
            required: ['files'],
            properties: {
                files: {
                    type: 'array',
                    items: { type: 'string', format: 'binary' },
                    description:
                        'JPEG, PNG, GIF, WebP — tối đa 10 file, mỗi file ≤ 5MB',
                },
            },
        },
    })
    @ApiQuery({
        name: 'productId',
        required: false,
        type: String,
        description: 'Gắn ảnh với product id (tùy chọn)',
    })
    @ApiCreatedResponse({
        description: 'Ví dụ phản hồi JSON',
        schema: { example: ResEx.productImage.upload },
    })
    @UseInterceptors(
        FilesInterceptor('files', 10, {
            fileFilter: (req, file, callback) => {
                const allowedMimes = [
                    'image/jpeg',
                    'image/png',
                    'image/gif',
                    'image/webp',
                ];
                if (allowedMimes.includes(file.mimetype)) {
                    callback(null, true);
                } else {
                    callback(
                        new Error(
                            'Only allowed to upload image files (JPEG, PNG, GIF, WebP)',
                        ),
                        false,
                    );
                }
            },
            limits: {
                fileSize: 5 * 1024 * 1024, // 5MB
            },
        }),
    )
    @HttpCode(HttpStatus.CREATED)
    @RequireRoles(UserRole.ADMIN)
    async uploadFiles(
        @UploadedFiles() files: Express.Multer.File[],
        @Query('productId') productId?: string,
    ): Promise<UploadFilesResponseDto> {
        if (!files || files.length === 0) {
            throw new Error('No files uploaded');
        }

        const filesToUpload = files.map((file) => ({
            originalname: file.originalname,
            buffer: file.buffer,
            mimetype: file.mimetype,
            size: file.size,
        }));

        const uploadedFiles = await this.productImageService.uploadFiles(
            filesToUpload,
            productId ? parseInt(productId) : undefined,
        );

        return {
            files: uploadedFiles,
            message: `Successfully uploaded ${uploadedFiles.length} files`,
        };
    }

    @Post('upload-and-create')
    @ApiOperation({
        summary: 'Upload ảnh và tạo bản ghi DB cho sản phẩm',
        operationId: 'product_image_upload_and_create',
    })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        description:
            'FormData: field `files`. Query `productId` bắt buộc. Không phải JSON. Header tùy chọn `Idempotency-Key` (UUID do client sinh) để tránh tạo bản ghi trùng khi thử lại.',
        schema: {
            type: 'object',
            required: ['files'],
            properties: {
                files: {
                    type: 'array',
                    items: { type: 'string', format: 'binary' },
                },
            },
        },
    })
    @ApiQuery({ name: 'productId', required: true, type: Number })
    @ApiQuery({ name: 'altText', required: false, type: String })
    @ApiQuery({ name: 'displayOrder', required: false, type: String })
    @ApiQuery({ name: 'isPrimary', required: false, type: String })
    @ApiCreatedResponse({
        description: 'Ví dụ phản hồi (mảng bản ghi ảnh)',
        schema: { example: ResEx.productImage.list },
    })
    @UseInterceptors(
        FilesInterceptor('files', 10, {
            fileFilter: (req, file, callback) => {
                const allowedMimes = [
                    'image/jpeg',
                    'image/png',
                    'image/gif',
                    'image/webp',
                ];
                if (allowedMimes.includes(file.mimetype)) {
                    callback(null, true);
                } else {
                    callback(
                        new Error(
                            'Only allowed to upload image files (JPEG, PNG, GIF, WebP)',
                        ),
                        false,
                    );
                }
            },
            limits: {
                fileSize: 5 * 1024 * 1024, // 5MB
            },
        }),
    )
    @HttpCode(HttpStatus.CREATED)
    @RequireRoles(UserRole.ADMIN)
    async uploadAndCreateProductImages(
        @UploadedFiles() files: Express.Multer.File[],
        @Query('productId', ParseIntPipe) productId: number,
        @Query('altText') altText?: string,
        @Query('displayOrder') displayOrder?: string,
        @Query('isPrimary') isPrimary?: string,
        @Headers('idempotency-key') idempotencyKey?: string,
    ): Promise<ProductImageResponseDto[]> {
        if (!files || files.length === 0) {
            throw new Error('No files uploaded');
        }

        const filesToUpload = files.map((file) => ({
            originalname: file.originalname,
            buffer: file.buffer,
            mimetype: file.mimetype,
            size: file.size,
        }));

        // Upload files to Supabase
        const uploadedFiles = await this.productImageService.uploadFiles(
            filesToUpload,
            productId,
        );

        // Create product image records in database
        const productImages: ProductImageResponseDto[] = [];
        for (let i = 0; i < uploadedFiles.length; i++) {
            const uploadedFile = uploadedFiles[i];
            const productImage =
                await this.productImageService.createProductImageFromUpload(
                    productId,
                    uploadedFile,
                    altText,
                    displayOrder ? parseInt(displayOrder) + i : i,
                    isPrimary === 'true' && i === 0,
                    idempotencyKey,
                );
            productImages.push(productImage);
        }

        return productImages;
    }
}
