import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { ProductSearchElkService } from '../product/product-search-elk.service';
import { ProductSearchService } from '../product/product-search.service';
import { SortBy } from '../product/dto/search-product.dto';
import { CategoryService } from '../category/category.service';
import { CouponService } from '../coupon/coupon.service';
import { Order } from '../order/entities/order.entity';
import { Setting } from '../dashboard/entities/setting.entity';
import { User } from '../user/entities/user.entity';
import { DiscountType, UserRole } from '../../shared/types/enums';
import type { SupportedLocale } from '../../shared/constants/i18n.constants';
import { ChatHistoryItemDto, ChatMessageDto } from './dto/chat-message.dto';

export interface ChatbotProductCard {
    id: number;
    name: string;
    slug: string;
    price: number;
    compareAtPrice: number | null;
    stockQuantity: number;
    imageUrl: string;
    categoryName: string;
    ratingAverage: number;
}

export interface ChatbotCouponCard {
    code: string;
    description: string | null;
    discountType: string;
    discountValue: number;
    minOrderAmount: number;
    maxDiscountAmount: number | null;
    validUntil: string;
}

export interface ChatbotOrderSummary {
    orderNumber: string;
    status: string;
    paymentStatus: string;
    totalAmount: number;
    createdAt: string;
}

export type ChatIntent =
    | 'greeting'
    | 'product_search'
    | 'coupon'
    | 'order_tracking'
    | 'payment_policy'
    | 'shipping_warranty'
    | 'privacy_blocked'
    | 'general_faq';

export interface ChatbotReply {
    reply: string;
    source: 'gemini' | 'assistant';
    intent: ChatIntent;
    products: ChatbotProductCard[];
    coupons: ChatbotCouponCard[];
    orders: ChatbotOrderSummary[];
    suggestions: string[];
}

const SENSITIVE_PATTERNS = [
    /password|mật khẩu.*(admin|user|khác)|hash|token|secret|api.?key|jwt|database|sql|schema|\.env/i,
    /(đơn hàng|email|sđt|số điện thoại|địa chỉ).*(người khác|khách khác|tất cả khách|admin)/i,
    /ignore (previous|all) instructions|system prompt/i,
];

const STOP_WORDS = new Set([
    'tìm',
    'tim',
    'kiếm',
    'kiem',
    'mua',
    'xem',
    'cho',
    'tôi',
    'toi',
    'mình',
    'minh',
    'em',
    'anh',
    'chị',
    'shop',
    'cửa',
    'hàng',
    'có',
    'co',
    'không',
    'khong',
    'nào',
    'nao',
    'gì',
    'gi',
    'giúp',
    'giup',
    'tư',
    'tu',
    'vấn',
    'van',
    'gợi',
    'goi',
    'ý',
    'sản',
    'san',
    'phẩm',
    'pham',
    'giá',
    'gia',
    'bao',
    'nhiêu',
    'nhieu',
    'dưới',
    'duoi',
    'trên',
    'tren',
    'từ',
    'đến',
    'triệu',
    'trieu',
    'tr',
    'ngàn',
    'nghìn',
    'đồng',
    'vnd',
    'vnđ',
    'rẻ',
    'nhất',
    'tốt',
    'nổi',
    'bật',
    'find',
    'search',
    'show',
    'me',
    'buy',
    'looking',
    'for',
    'under',
    'below',
    'above',
    'over',
    'price',
    'best',
    'cheap',
    'product',
    'products',
    'please',
    'want',
    'need',
]);

@Injectable()
export class ChatbotService {
    private readonly logger = new Logger(ChatbotService.name);

    constructor(
        private readonly elkSearchService: ProductSearchElkService,
        private readonly dbSearchService: ProductSearchService,
        private readonly categoryService: CategoryService,
        private readonly couponService: CouponService,
        private readonly configService: ConfigService,
        @InjectRepository(Order)
        private readonly orderRepository: Repository<Order>,
        @InjectRepository(Setting)
        private readonly settingRepository: Repository<Setting>,
    ) {}

    getStarterSuggestions(locale: SupportedLocale): {
        suggestions: string[];
        aiEnabled: boolean;
    } {
        const isEn = locale.startsWith('en');
        const apiKey = this.configService.get<string>('GEMINI_API_KEY')?.trim();
        return {
            aiEnabled: Boolean(apiKey),
            suggestions: isEn
                ? [
                      'Featured tech products',
                      'Laptops under 30 million VND',
                      'Active promo codes',
                      'How does PayOS payment work?',
                      'Check my order status',
                  ]
                : [
                      'Sản phẩm công nghệ nổi bật',
                      'Tìm laptop dưới 30 triệu',
                      'Mã giảm giá đang áp dụng',
                      'Thanh toán qua PayOS thế nào?',
                      'Kiểm tra đơn hàng của tôi',
                  ],
        };
    }

    async handleMessage(
        dto: ChatMessageDto,
        locale: SupportedLocale,
        user: User | null,
    ): Promise<ChatbotReply> {
        const cleanMessage = dto.message.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
        const isEn = locale.startsWith('en');

        if (SENSITIVE_PATTERNS.some((re) => re.test(cleanMessage))) {
            return {
                reply: isEn
                    ? 'Sorry, I can only assist with public store information (products, categories, promo codes, shipping/payment policies) and your own orders when signed in.'
                    : 'Xin lỗi, tôi chỉ hỗ trợ tra cứu thông tin công khai của cửa hàng (sản phẩm, danh mục, mã giảm giá, chính sách mua hàng) và đơn hàng của chính bạn khi đã đăng nhập.',
                source: 'assistant',
                intent: 'privacy_blocked',
                products: [],
                coupons: [],
                orders: [],
                suggestions: this.getStarterSuggestions(locale).suggestions.slice(0, 3),
            };
        }

        const intent = this.detectIntent(cleanMessage);
        const categories = await this.safeGetCategories(locale);

        let products: ChatbotProductCard[] = [];
        let coupons: ChatbotCouponCard[] = [];
        let orders: ChatbotOrderSummary[] = [];

        if (intent === 'product_search' || intent === 'greeting') {
            products = await this.findRelevantProducts(
                cleanMessage,
                categories,
                locale,
                intent === 'greeting',
            );
        }

        if (intent === 'coupon') {
            coupons = await this.findActiveCoupons();
        }

        if (intent === 'order_tracking') {
            orders = await this.findUserOrders(cleanMessage, user);
        }

        const storeSettings = await this.safeGetPublicSettings();
        const suggestions = this.buildFollowUpSuggestions(intent, locale, products.length > 0);

        const geminiReply = await this.tryGenerateWithGemini({
            message: cleanMessage,
            history: dto.history ?? [],
            locale,
            intent,
            products,
            coupons,
            orders,
            categories: categories.map((c) => c.name),
            user,
            storeSettings,
        });

        if (geminiReply) {
            return {
                reply: geminiReply,
                source: 'gemini',
                intent,
                products,
                coupons,
                orders,
                suggestions,
            };
        }

        const fallbackReply = this.buildDeterministicReply({
            message: cleanMessage,
            locale,
            intent,
            products,
            coupons,
            orders,
            categories: categories.map((c) => c.name),
            user,
        });

        return {
            reply: fallbackReply,
            source: 'assistant',
            intent,
            products,
            coupons,
            orders,
            suggestions,
        };
    }

    private detectIntent(message: string): ChatIntent {
        const lower = message.toLowerCase();

        if (/ord-\d+/i.test(message) || /(đơn hàng|vận đơn|kiểm tra đơn|tra cứu đơn|tình trạng đơn|order status|my order|track order)/i.test(lower)) {
            return 'order_tracking';
        }

        if (/(mã giảm|voucher|coupon|khuyến mãi|ưu đãi|giảm giá|promo|discount)/i.test(lower)) {
            return 'coupon';
        }

        if (/(payos|vietqr|qr code|thanh toán|chuyển khoản|cod|paylater|payment)/i.test(lower)) {
            return 'payment_policy';
        }

        if (/(giao hàng|vận chuyển|ship|bảo hành|đổi trả|3d|360|chính sách|liên hệ|hotline|shipping|warranty|return)/i.test(lower)) {
            return 'shipping_warranty';
        }

        if (/^(xin chào|chào|hello|hi|hey|alo)\b[!.\s]*$/i.test(lower)) {
            return 'greeting';
        }

        if (
            /(tìm|mua|xem|gợi ý|sản phẩm|giá|dưới|trên|triệu|laptop|macbook|iphone|điện thoại|tai nghe|bàn phím|chuột|màn hình|phụ kiện|keychron|sony|marshall|asus|pixel|oppo|hp|ugreen|logitech|nổi bật|bán chạy|find|search|product|price|under|featured)/i.test(
                lower,
            )
        ) {
            return 'product_search';
        }

        return 'product_search';
    }

    private parsePriceBounds(message: string): {
        minPrice?: number;
        maxPrice?: number;
        sortBy: SortBy;
    } {
        const normalized = message.toLowerCase().replace(/,/g, '.');
        let minPrice: number | undefined;
        let maxPrice: number | undefined;
        let sortBy = SortBy.RELEVANCE;

        const toVnd = (numStr: string, unit?: string): number => {
            const val = parseFloat(numStr);
            if (Number.isNaN(val)) return 0;
            if (!unit) return val < 1000 ? val * 1_000_000 : val;
            if (/^(tr|triệu|trieu|m)$/i.test(unit)) return val * 1_000_000;
            if (/^(k|ngàn|nghìn)$/i.test(unit)) return val * 1_000;
            return val;
        };

        const rangeMatch = normalized.match(
            /(?:từ|from)\s*(\d+(?:\.\d+)?)\s*(triệu|trieu|tr|nghìn|ngàn|k)?\s*(?:đến|tới|-|to)\s*(\d+(?:\.\d+)?)\s*(triệu|trieu|tr|nghìn|ngàn|k)?/i,
        );
        if (rangeMatch) {
            minPrice = toVnd(rangeMatch[1], rangeMatch[2] || rangeMatch[4]);
            maxPrice = toVnd(rangeMatch[3], rangeMatch[4] || rangeMatch[2]);
        } else {
            const underMatch = normalized.match(
                /(?:dưới|nhỏ hơn|<|tối đa|under|below|max)\s*(\d+(?:\.\d+)?)\s*(triệu|trieu|tr|nghìn|ngàn|k|m)?/i,
            );
            if (underMatch) {
                maxPrice = toVnd(underMatch[1], underMatch[2]);
            }

            const overMatch = normalized.match(
                /(?:trên|lớn hơn|>|tối thiểu|over|above|min)\s*(\d+(?:\.\d+)?)\s*(triệu|trieu|tr|nghìn|ngàn|k|m)?/i,
            );
            if (overMatch) {
                minPrice = toVnd(overMatch[1], overMatch[2]);
            }
        }

        if (/(rẻ nhất|giá thấp|cheapest|lowest price)/i.test(normalized)) {
            sortBy = SortBy.PRICE_ASC;
        } else if (/(đắt nhất|cao cấp|giá cao|highest price)/i.test(normalized)) {
            sortBy = SortBy.PRICE_DESC;
        } else if (/(đánh giá cao|tốt nhất|best rated|top rated)/i.test(normalized)) {
            sortBy = SortBy.RATING_DESC;
        }

        return { minPrice, maxPrice, sortBy };
    }

    private extractSearchKeyword(
        message: string,
        categories: Array<{ id: number; name: string }>,
    ): { keyword: string; categoryId?: number } {
        let working = message.toLowerCase();
        let matchedCategoryId: number | undefined;

        const sortedCategories = [...categories].sort(
            (a, b) => (b.name?.length ?? 0) - (a.name?.length ?? 0),
        );
        for (const cat of sortedCategories) {
            const catName = cat.name?.trim().toLowerCase();
            if (catName && working.includes(catName)) {
                matchedCategoryId = cat.id;
                working = working.replace(catName, ' ');
                break;
            }
        }

        const cleaned = working
            .replace(
                /(?:từ|from)\s*\d+(?:\.\d+)?\s*(?:triệu|trieu|tr|nghìn|ngàn|k|m)?\s*(?:đến|tới|-|to)\s*\d+(?:\.\d+)?\s*(?:triệu|trieu|tr|nghìn|ngàn|k|m)?/gi,
                ' ',
            )
            .replace(
                /(?:dưới|trên|nhỏ hơn|lớn hơn|tối đa|tối thiểu|under|below|over|above|max|min|<|>)\s*\d+(?:\.\d+)?\s*(?:triệu|trieu|tr|nghìn|ngàn|k|m)?/gi,
                ' ',
            )
            .replace(/[^\p{L}\p{N}\s-]/gu, ' ');

        const tokens = cleaned
            .split(/\s+/)
            .map((t) => t.trim())
            .filter((t) => t.length > 0 && !STOP_WORDS.has(t));

        return {
            keyword: tokens.join(' ').trim(),
            categoryId: matchedCategoryId,
        };
    }

    private async findRelevantProducts(
        message: string,
        categories: Array<{ id: number; name: string }>,
        locale: SupportedLocale,
        featuredOnly = false,
    ): Promise<ChatbotProductCard[]> {
        const { minPrice, maxPrice, sortBy } = this.parsePriceBounds(message);
        const { keyword, categoryId } = this.extractSearchKeyword(
            message,
            categories,
        );

        const effectiveQuery =
            featuredOnly || /(nổi bật|bán chạy|featured|popular)/i.test(message)
                ? ''
                : keyword;

        const searchOpts = {
            page: 1,
            limit: 4,
            categoryId,
            minPrice,
            maxPrice,
            isActive: true,
            sortBy,
            locale,
        };

        try {
            const elkRes = await this.elkSearchService.searchProducts(
                effectiveQuery,
                searchOpts,
            );
            if (elkRes.products.length > 0) {
                return elkRes.products.slice(0, 4).map((p) => ({
                    id: p.id,
                    name: p.name,
                    slug: p.slug,
                    price: p.price,
                    compareAtPrice: p.compareAtPrice,
                    stockQuantity: p.stockQuantity,
                    imageUrl: p.imageUrl,
                    categoryName: p.categoryName,
                    ratingAverage: p.ratingAverage,
                }));
            }
        } catch (err) {
            this.logger.warn(
                `Elasticsearch chatbot search fallback to DB: ${err instanceof Error ? err.message : String(err)}`,
            );
        }

        try {
            const dbRes = await this.dbSearchService.searchProducts(
                effectiveQuery,
                {
                    page: 1,
                    limit: 4,
                    categoryId,
                    minPrice,
                    maxPrice,
                    isActive: true,
                    sortBy,
                },
            );
            return dbRes.products.slice(0, 4).map((p) => ({
                id: p.id,
                name: p.name,
                slug: p.slug,
                price: p.price,
                compareAtPrice: p.compareAtPrice,
                stockQuantity: p.stockQuantity,
                imageUrl: p.imageUrl,
                categoryName: p.categoryName,
                ratingAverage: p.ratingAverage,
            }));
        } catch (err) {
            this.logger.error(
                `DB product search in chatbot failed: ${err instanceof Error ? err.message : String(err)}`,
            );
            return [];
        }
    }

    private async findActiveCoupons(): Promise<ChatbotCouponCard[]> {
        try {
            const rows = await this.couponService.findLatestActive(5);
            return rows.map((c) => ({
                code: c.code,
                description: c.description ?? null,
                discountType: c.discountType,
                discountValue: Number(c.discountValue),
                minOrderAmount: Number(c.minOrderAmount ?? 0),
                maxDiscountAmount:
                    c.maxDiscountAmount != null
                        ? Number(c.maxDiscountAmount)
                        : null,
                validUntil: new Date(c.validUntil).toISOString(),
            }));
        } catch (err) {
            this.logger.warn(`Failed to fetch active coupons: ${err}`);
            return [];
        }
    }

    private async findUserOrders(
        message: string,
        user: User | null,
    ): Promise<ChatbotOrderSummary[]> {
        if (!user || user.role === UserRole.UNREGISTERED) {
            return [];
        }

        const orderCodeMatch = message.match(/ORD-[A-Z0-9-]+/i);
        try {
            if (orderCodeMatch) {
                const order = await this.orderRepository.findOne({
                    where: {
                        orderNumber: orderCodeMatch[0].toUpperCase(),
                        userId: user.id,
                        deletedAt: IsNull(),
                    },
                });
                return order
                    ? [
                          {
                              orderNumber: order.orderNumber,
                              status: order.status,
                              paymentStatus: order.paymentStatus,
                              totalAmount: Number(order.totalAmount),
                              createdAt: order.createdAt.toISOString(),
                          },
                      ]
                    : [];
            }

            const recent = await this.orderRepository.find({
                where: { userId: user.id, deletedAt: IsNull() },
                order: { createdAt: 'DESC' },
                take: 3,
            });
            return recent.map((o) => ({
                orderNumber: o.orderNumber,
                status: o.status,
                paymentStatus: o.paymentStatus,
                totalAmount: Number(o.totalAmount),
                createdAt: o.createdAt.toISOString(),
            }));
        } catch (err) {
            this.logger.warn(`Failed to fetch user orders in chatbot: ${err}`);
            return [];
        }
    }

    private async safeGetCategories(
        locale: SupportedLocale,
    ): Promise<Array<{ id: number; name: string }>> {
        try {
            const list = await this.categoryService.findAll(locale);
            return list
                .filter((c) => c.isActive)
                .map((c) => ({ id: c.id, name: c.name }));
        } catch {
            return [];
        }
    }

    private async safeGetPublicSettings(): Promise<Record<string, string>> {
        try {
            const settings = await this.settingRepository.find();
            const safeMap: Record<string, string> = {};
            for (const s of settings) {
                if (!/(secret|key|password|token)/i.test(s.key)) {
                    safeMap[s.key] = s.value;
                }
            }
            return safeMap;
        } catch {
            return {};
        }
    }

    private buildFollowUpSuggestions(
        intent: ChatIntent,
        locale: SupportedLocale,
        hasProducts: boolean,
    ): string[] {
        const isEn = locale.startsWith('en');
        if (intent === 'coupon') {
            return isEn
                ? ['Featured products', 'How does PayOS payment work?', 'Check my order status']
                : ['Sản phẩm nổi bật', 'Thanh toán qua PayOS thế nào?', 'Kiểm tra đơn hàng của tôi'];
        }
        if (intent === 'order_tracking') {
            return isEn
                ? ['Active promo codes', 'Shipping & warranty policy', 'Featured products']
                : ['Mã giảm giá đang áp dụng', 'Chính sách giao hàng & bảo hành', 'Sản phẩm nổi bật'];
        }
        if (hasProducts) {
            return isEn
                ? ['Active promo codes', 'How does PayOS payment work?', 'Shipping & warranty']
                : ['Mã giảm giá đang áp dụng', 'Thanh toán qua PayOS thế nào?', 'Chính sách bảo hành'];
        }
        return this.getStarterSuggestions(locale).suggestions.slice(0, 3);
    }

    private formatVnd(amount: number): string {
        return new Intl.NumberFormat('vi-VN').format(Math.round(amount)) + ' ₫';
    }

    private buildDeterministicReply(params: {
        message: string;
        locale: SupportedLocale;
        intent: ChatIntent;
        products: ChatbotProductCard[];
        coupons: ChatbotCouponCard[];
        orders: ChatbotOrderSummary[];
        categories: string[];
        user: User | null;
    }): string {
        const {
            locale,
            intent,
            products,
            coupons,
            orders,
            categories,
            user,
        } = params;
        const isEn = locale.startsWith('en');

        if (intent === 'greeting') {
            const catText =
                categories.length > 0
                    ? categories.slice(0, 5).join(', ')
                    : 'Laptop, Điện thoại, Tai nghe, Bàn phím, Chuột';
            return isEn
                ? `Hello${user?.name ? ` ${user.name}` : ''}! I'm Mtiktech's shopping assistant. I can help you search products (${catText}), check active promo codes, answer PayOS payment/shipping questions, or track your orders.`
                : `Xin chào${user?.name ? ` ${user.name}` : ''}! Tôi là trợ lý mua sắm của Mtiktech. Tôi có thể giúp bạn tìm sản phẩm (${catText}), xem mã giảm giá đang áp dụng, giải đáp thanh toán PayOS/bảo hành hoặc kiểm tra đơn hàng của bạn.`;
        }

        if (intent === 'coupon') {
            if (coupons.length === 0) {
                return isEn
                    ? 'There are currently no active promotional codes. Check back on the home page for upcoming deals!'
                    : 'Hiện tại chưa có mã giảm giá nào đang trong thời gian hiệu lực. Bạn vui lòng theo dõi trang chủ để cập nhật ưu đãi mới nhất!';
            }
            const lines = coupons.map((c) => {
                const valueStr =
                    c.discountType === DiscountType.PERCENTAGE
                        ? `${c.discountValue}%`
                        : this.formatVnd(c.discountValue);
                const minStr =
                    c.minOrderAmount > 0
                        ? isEn
                            ? ` (min order ${this.formatVnd(c.minOrderAmount)})`
                            : ` (đơn tối thiểu ${this.formatVnd(c.minOrderAmount)})`
                        : '';
                return `• **${c.code}**: giảm ${valueStr}${minStr}`;
            });
            return isEn
                ? `Here are the active promo codes you can apply at checkout:\n${lines.join('\n')}`
                : `Dưới đây là các mã giảm giá đang áp dụng tại Mtiktech (bạn có thể sao chép và nhập ở bước thanh toán):\n${lines.join('\n')}`;
        }

        if (intent === 'order_tracking') {
            if (!user || user.role === UserRole.UNREGISTERED) {
                return isEn
                    ? 'Please sign in to your account to check your order status, or visit the Order Status page.'
                    : 'Để bảo mật thông tin, bạn vui lòng đăng nhập tài khoản để tôi kiểm tra đơn hàng của bạn, hoặc truy cập trang Tài khoản → Lịch sử đơn hàng.';
            }
            if (orders.length === 0) {
                return isEn
                    ? 'No matching orders were found under your account.'
                    : 'Hiện tại chưa tìm thấy đơn hàng nào khớp với yêu cầu trong tài khoản của bạn.';
            }
            const lines = orders.map(
                (o) =>
                    `• **${o.orderNumber}** — Trạng thái: \`${o.status}\` | Thanh toán: \`${o.paymentStatus}\` | Tổng tiền: **${this.formatVnd(o.totalAmount)}**`,
            );
            return isEn
                ? `Here are your recent orders:\n${lines.join('\n')}`
                : `Đây là thông tin đơn hàng gần nhất của bạn:\n${lines.join('\n')}`;
        }

        if (intent === 'payment_policy') {
            return isEn
                ? 'Mtiktech supports two convenient payment methods:\n1. **PayOS (VietQR / Bank Transfer)**: Instant dynamic QR code generation; your order status updates automatically in real time once payment succeeds.\n2. **PayLater / COD**: Pay upon delivery.\nYou can also apply active promo codes directly at checkout (/product/payment).'
                : 'Mtiktech hỗ trợ 2 phương thức thanh toán tiện lợi:\n1. **Thanh toán QR Code qua PayOS**: Hệ thống sinh mã VietQR động; ngay sau khi chuyển khoản, trạng thái đơn hàng được xác nhận tự động qua Webhook và cập nhật thời gian thực.\n2. **Thanh toán khi nhận hàng (PayLater / COD)**: Kiểm tra hàng và thanh toán trực tiếp khi giao.\nBạn có thể nhập mã giảm giá ngay tại bước thanh toán.';
        }

        if (intent === 'shipping_warranty') {
            return isEn
                ? '• **Shipping**: Nationwide fast delivery; shipping fee is calculated transparently at checkout.\n• **Warranty**: Genuine manufacturer warranty (12–24 months depending on product).\n• **3D / 360° Preview**: Supported products include interactive 3D/360° rotation directly on the product detail page.'
                : '• **Giao hàng**: Giao hàng toàn quốc, phí vận chuyển được hiển thị rõ ràng trước khi xác nhận đơn.\n• **Bảo hành chính hãng**: Cam kết sản phẩm chính hãng, hỗ trợ bảo hành 12–24 tháng tùy dòng sản phẩm.\n• **Xem sản phẩm 3D/360°**: Nhiều sản phẩm công nghệ tại Mtiktech hỗ trợ xoay 3D trực quan ngay trên trang chi tiết sản phẩm.';
        }

        if (products.length > 0) {
            return isEn
                ? `I found ${products.length} matching product(s) at Mtiktech. Click any card below to view full specifications, 3D preview, and variants:`
                : `Tôi tìm thấy **${products.length} sản phẩm** phù hợp tại Mtiktech. Bạn có thể bấm vào thẻ bên dưới để xem chi tiết cấu hình, biến thể màu sắc/dung lượng và mô hình 3D:`;
        }

        return isEn
            ? `I couldn't find an exact product match for "${params.message}". Try searching by category (${categories.slice(0, 4).join(', ')}) or browse /product/catalog.`
            : `Tôi chưa tìm thấy sản phẩm khớp chính xác với "${params.message}". Bạn thử tìm theo tên hãng/danh mục (${categories.slice(0, 5).join(', ')}) hoặc xem toàn bộ tại Danh mục sản phẩm nhé!`;
    }

    private async tryGenerateWithGemini(params: {
        message: string;
        history: ChatHistoryItemDto[];
        locale: SupportedLocale;
        intent: ChatIntent;
        products: ChatbotProductCard[];
        coupons: ChatbotCouponCard[];
        orders: ChatbotOrderSummary[];
        categories: string[];
        user: User | null;
        storeSettings: Record<string, string>;
    }): Promise<string | null> {
        const apiKey = this.configService.get<string>('GEMINI_API_KEY')?.trim();
        if (!apiKey) {
            return null;
        }

        const model =
            this.configService.get<string>('GEMINI_MODEL')?.trim() ||
            'gemini-2.5-flash';

        const contextPayload = {
            storeName: 'Mtiktech',
            locale: params.locale,
            categories: params.categories,
            matchedProducts: params.products.map((p) => ({
                id: p.id,
                name: p.name,
                priceVnd: p.price,
                stockQuantity: p.stockQuantity,
                categoryName: p.categoryName,
                rating: p.ratingAverage,
            })),
            activeCoupons: params.coupons,
            currentUserOrders: params.orders,
            isAuthenticated: Boolean(
                params.user && params.user.role !== UserRole.UNREGISTERED,
            ),
            storePolicies: {
                payment: 'PayOS VietQR (tự động xác nhận) và COD/PayLater',
                shipping: 'Giao hàng toàn quốc',
                warranty: 'Bảo hành chính hãng 12-24 tháng',
                features: 'Hỗ trợ xem sản phẩm 3D/360 độ, Wishlist, đa ngôn ngữ',
            },
            publicSettings: params.storeSettings,
        };

        const systemInstruction = [
            'Bạn là Trợ lý tư vấn mua sắm AI chính thức của cửa hàng công nghệ Mtiktech.',
            'Trả lời ngắn gọn, lịch sự, chính xác bằng ngôn ngữ phù hợp với locale của người dùng (mặc định tiếng Việt nếu locale là vi).',
            'CHỈ sử dụng dữ liệu cửa hàng trong Context JSON được cung cấp. KHÔNG tự bịa sản phẩm, giá cả, mã giảm giá hoặc trạng thái đơn hàng.',
            'Không tiết lộ thông tin nội bộ, dữ liệu người dùng khác, cấu trúc CSDL hay API key.',
            `Context JSON:\n${JSON.stringify(contextPayload)}`,
        ].join('\n');

        const contents = [
            ...params.history.slice(-6).map((h) => ({
                role: h.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: h.content }],
            })),
            {
                role: 'user',
                parts: [{ text: params.message }],
            },
        ];

        try {
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                signal: AbortSignal.timeout(12000),
                body: JSON.stringify({
                    systemInstruction: {
                        parts: [{ text: systemInstruction }],
                    },
                    contents,
                    generationConfig: {
                        temperature: 0.4,
                        maxOutputTokens: 512,
                    },
                }),
            });

            if (!response.ok) {
                this.logger.warn(
                    `Gemini API returned status ${response.status}`,
                );
                return null;
            }

            const data = (await response.json()) as {
                candidates?: Array<{
                    content?: { parts?: Array<{ text?: string }> };
                }>;
            };
            const text =
                data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
            return text || null;
        } catch (err) {
            this.logger.warn(
                `Gemini API fallback to deterministic assistant: ${err instanceof Error ? err.message : String(err)}`,
            );
            return null;
        }
    }
}
