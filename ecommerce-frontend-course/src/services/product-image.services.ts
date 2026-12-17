import axiosInstance from '@/lib/api/axios';

export interface ProductImageItem {
  id: number;
  productId: number;
  imageUrl: string;
  altText?: string | null;
  displayOrder: number;
  isPrimary: boolean;
}

export const productImageService = {
  /** Lấy danh sách ảnh của sản phẩm */
  getByProductId: async (productId: number): Promise<ProductImageItem[]> => {
    return axiosInstance.get<ProductImageItem[]>(
      `/product-image/product/${productId}`,
    );
  },

  /** Upload nhiều file và tạo bản ghi DB cho sản phẩm */
  uploadAndCreate: async (
    productId: number,
    files: File[],
    options?: { altText?: string; displayOrder?: number; isPrimary?: boolean },
  ): Promise<ProductImageItem[]> => {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));

    const params: Record<string, string | number | boolean> = { productId };
    if (options?.altText) params.altText = options.altText;
    if (options?.displayOrder !== undefined)
      params.displayOrder = options.displayOrder;
    if (options?.isPrimary !== undefined) params.isPrimary = options.isPrimary;

    return axiosInstance.post<ProductImageItem[]>(
      '/product-image/upload-and-create',
      formData,
      {
        params,
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
  },

  /** Upload file thuần (không tạo bản ghi DB) */
  uploadFiles: async (
    files: File[],
    productId?: number,
  ): Promise<{ url: string; path: string; name: string }[]> => {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));

    return axiosInstance.post(
      '/product-image/upload',
      formData,
      {
        params: productId !== undefined ? { productId } : undefined,
        headers: { 'Content-Type': 'multipart/form-data' },
      },
    );
  },

  /** Xoá ảnh */
  deleteImage: async (id: number): Promise<void> => {
    return axiosInstance.delete<void>(`/product-image/${id}`);
  },

  /** Cập nhật metadata ảnh */
  updateImage: async (
    id: number,
    data: Partial<Pick<ProductImageItem, 'altText' | 'displayOrder' | 'isPrimary'>>,
  ): Promise<ProductImageItem> => {
    return axiosInstance.put<ProductImageItem>(`/product-image/${id}`, data);
  },
};
