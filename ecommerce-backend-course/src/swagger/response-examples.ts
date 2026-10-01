/**
 * Ví dụ JSON phản hồi cho Swagger UI (minh họa; payload thực tế có thể khác).
 */
export const ResEx = {
    auth: {
        signUp: {
            success: true,
            message: 'Đăng ký thành công. Vui lòng kiểm tra email.',
        },
        resendVerification: {
            success: true,
            message: 'Email xác minh đã được gửi lại.',
        },
        verifyEmail: {
            success: true,
            message: 'Email đã được xác minh.',
        },
        signIn: {
            success: true,
            user: {
                id: 'usr_01',
                email: 'user@example.com',
                name: 'Nguyễn Văn A',
                emailVerified: true,
            },
        },
        signOut: { success: true, message: 'Đã đăng xuất.' },
        me: {
            success: true,
            authenticated: true,
            user: {
                id: 'usr_01',
                email: 'user@example.com',
                name: 'Nguyễn Văn A',
                image: null,
                emailVerified: true,
            },
        },
        session: {
            success: true,
            authenticated: true,
            session: {
                token: 'sess_xxx',
                expiresAt: '2026-04-05T12:00:00.000Z',
            },
            user: { id: 'usr_01', email: 'user@example.com', name: 'A' },
        },
        check: {
            authenticated: true,
            user: { id: 'usr_01', email: 'user@example.com', name: 'A' },
        },
        forgotPassword: {
            success: true,
            message:
                'Nếu email tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi.',
        },
        resetPassword: { success: true, message: 'Mật khẩu đã được cập nhật.' },
        guest: {
            success: true,
            user: {
                id: 'guest_01',
                name: 'Guest',
                email: 'guest@local',
                role: 'unregistered',
            },
            token: 'sess_guest_xxx',
        },
    },

    account: {
        entity: {
            id: 'acc_01',
            accountId: 'google_123',
            providerId: 'google',
            userId: 'usr_01',
            accessToken: null,
            refreshToken: null,
            createdAt: '2026-03-01T00:00:00.000Z',
        },
        list: [
            {
                id: 'acc_01',
                accountId: 'google_123',
                providerId: 'google',
                userId: 'usr_01',
            },
        ],
        page: {
            data: [
                {
                    id: 'acc_01',
                    accountId: 'google_123',
                    providerId: 'google',
                },
            ],
            total: 1,
            page: 1,
            pageSize: 10,
        },
        remove: { success: true },
    },

    user: {
        getUser: {
            id: 'usr_01',
            email: 'user@example.com',
            name: 'Nguyễn Văn A',
            role: 'customer',
            image: null,
        },
    },

    category: {
        one: {
            id: 1,
            name: 'Điện thoại',
            slug: 'dien-thoai',
            description: 'Danh mục điện thoại',
            imageUrl: 'https://cdn.example.com/cat/1.jpg',
            parentId: null,
            isActive: true,
            displayOrder: 0,
        },
        list: [
            {
                id: 1,
                name: 'Điện thoại',
                slug: 'dien-thoai',
                isActive: true,
                displayOrder: 0,
            },
        ],
    },

    product: {
        one: {
            id: 1,
            categoryId: 1,
            name: 'iPhone 15',
            slug: 'iphone-15',
            shortDescription: 'Smartphone',
            description: 'Mô tả chi tiết',
            price: 25990000,
            compareAtPrice: 27990000,
            stockQuantity: 50,
            sku: 'SKU-IPH15-128',
            isActive: true,
            isFeatured: true,
        },
        search: {
            products: [
                {
                    id: 1,
                    name: 'iPhone 15',
                    slug: 'iphone-15',
                    price: 25990000,
                    imageUrl: 'https://cdn.example.com/p/1.jpg',
                },
            ],
            total: 42,
            page: 1,
            limit: 12,
            totalPages: 4,
        },
        suggest: {
            suggestions: ['iphone', 'iphone 15', 'iphone case'],
        },
    },

    profile: {
        get: {
            id: 'usr_01',
            email: 'user@example.com',
            name: 'Nguyễn Văn A',
            phone: '0901234567',
            image: null,
        },
        addresses: [
            {
                id: 1,
                fullName: 'Nguyễn Văn A',
                phone: '0901234567',
                addressLine1: '123 Đường ABC',
                city: 'TP.HCM',
                district: 'Quận 1',
                ward: 'Bến Nghé',
                isDefault: true,
            },
        ],
        addressOne: {
            id: 1,
            fullName: 'Nguyễn Văn A',
            phone: '0901234567',
            addressLine1: '123 Đường ABC',
            city: 'TP.HCM',
            district: 'Quận 1',
            ward: 'Bến Nghé',
            isDefault: true,
        },
        orderHistory: {
            data: [
                {
                    id: 100,
                    status: 'pending',
                    totalAmount: 1500000,
                    createdAt: '2026-03-20T10:00:00.000Z',
                },
            ],
            total: 1,
            page: 1,
            pageSize: 10,
        },
    },

    order: {
        cart: {
            id: 50,
            status: 'draft',
            totalAmount: 0,
            items: [],
        },
        one: {
            id: 50,
            userId: 'usr_01',
            status: 'pending',
            totalAmount: 25990000,
            customerName: 'Nguyễn Văn A',
            items: [
                {
                    id: 1,
                    productId: 1,
                    quantity: 1,
                    unitPrice: 25990000,
                },
            ],
        },
        list: [
            {
                id: 50,
                status: 'pending',
                totalAmount: 25990000,
                createdAt: '2026-03-20T10:00:00.000Z',
            },
        ],
        page: {
            data: [
                {
                    id: 50,
                    status: 'pending',
                    totalAmount: 25990000,
                },
            ],
            total: 1,
            page: 1,
            limit: 10,
        },
        couponApply: {
            id: 50,
            couponCode: 'SALE10',
            discountAmount: 100000,
            totalAmount: 24890000,
        },
        couponRemove: {
            id: 50,
            couponCode: null,
            totalAmount: 25990000,
        },
        item: {
            id: 1,
            orderId: 50,
            productId: 1,
            quantity: 2,
            unitPrice: 25990000,
        },
    },

    coupon: {
        featured: [
            {
                id: 1,
                code: 'SALE10',
                description: 'Giảm 10%',
                discountType: 'percent',
                discountValue: 10,
                minOrderAmount: 500000,
                maxDiscountAmount: 100000,
                validFrom: '2026-03-01T00:00:00.000Z',
                validUntil: '2026-12-31T23:59:59.000Z',
            },
        ],
        validate: {
            valid: true,
            code: 'SALE10',
            discountAmount: 50000,
            message: 'Áp dụng được cho đơn hiện tại.',
        },
    },

    payment: {
        create: {
            id: 1,
            orderId: 50,
            status: 'pending',
            amount: 25990000,
            paymentMethod: 'bank_transfer',
            payUrl: 'https://pay.payos.vn/...',
        },
        status: {
            id: 1,
            status: 'completed',
            amount: 25990000,
        },
        page: {
            data: [
                {
                    id: 1,
                    orderId: 50,
                    status: 'completed',
                    amount: 25990000,
                },
            ],
            total: 1,
            page: 1,
            limit: 10,
        },
        detailed: {
            id: 1,
            orderId: 50,
            status: 'completed',
            amount: 25990000,
            transactionId: 'txn_xxx',
            order: { id: 50, status: 'paid' },
        },
        webhook: { success: true, message: 'Webhook processed' },
        payosReturn: {
            success: true,
            paymentId: 1,
            message: 'Thanh toán thành công',
        },
    },

    productImage: {
        one: {
            id: 1,
            productId: 1,
            imageUrl: 'https://cdn.example.com/product-1/product-123.jpg',
            altText: 'Ảnh chính',
            displayOrder: 0,
            isPrimary: true,
            createdAt: '2026-03-20T10:00:00.000Z',
        },
        list: [
            {
                id: 1,
                productId: 1,
                imageUrl: 'https://cdn.example.com/product-1/product-123.jpg',
                altText: 'Ảnh 1',
                displayOrder: 0,
                isPrimary: true,
                createdAt: '2026-03-20T10:00:00.000Z',
            },
        ],
        upload: {
            files: [
                {
                    originalName: 'a.jpg',
                    filename: 'uuid.jpg',
                    path: 'product-1/product-123.jpg',
                    publicUrl:
                        'https://cdn.example.com/product-1/product-123.jpg',
                    size: 102400,
                    mimetype: 'image/jpeg',
                },
            ],
            message: 'Successfully uploaded 1 files',
        },
    },
} as const;
