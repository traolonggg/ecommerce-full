import { Injectable } from '@nestjs/common';
import { apiBadRequest } from '../../shared/helpers/api-i18n';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from '../order/entities/order.entity';
import { OrderItem } from '../order/entities/order-item.entity';
import { Product } from '../product/entities/product.entity';
import { OrderStatus, PaymentStatus } from '../../shared/types/enums';
import { Setting } from './entities/setting.entity';

type DateBounds = { from: Date; to: Date };

@Injectable()
export class DashboardService {
    constructor(
        @InjectRepository(Order)
        private readonly orderRepository: Repository<Order>,
        @InjectRepository(OrderItem)
        private readonly orderItemRepository: Repository<OrderItem>,
        @InjectRepository(Product)
        private readonly productRepository: Repository<Product>,
        @InjectRepository(Setting)
        private readonly settingRepository: Repository<Setting>,
    ) {}

    async getAllSettings(): Promise<Setting[]> {
        return this.settingRepository.find({ order: { key: 'ASC' } });
    }

    async updateSetting(key: string, value: string): Promise<Setting> {
        let setting = await this.settingRepository.findOne({ where: { key } });
        if (!setting) {
            setting = this.settingRepository.create({ key, value });
        } else {
            setting.value = value;
        }
        return this.settingRepository.save(setting);
    }

    private resolveBounds(fromStr?: string, toStr?: string): DateBounds {
        const toInput = toStr ? new Date(toStr) : new Date();
        if (Number.isNaN(toInput.getTime())) {
            apiBadRequest('errors.dashboard.invalidToDate');
        }
        let fromInput: Date;
        if (fromStr) {
            fromInput = new Date(fromStr);
            if (Number.isNaN(fromInput.getTime())) {
                apiBadRequest('errors.dashboard.invalidFromDate');
            }
        } else {
            fromInput = new Date(toInput);
            fromInput.setUTCDate(fromInput.getUTCDate() - 30);
        }
        const start = fromInput;
        const end = toInput;
        // UC12.1: from > to phải bị từ chối, không tự động hoán đổi
        if (start > end) {
            apiBadRequest('errors.dashboard.fromAfterTo');
        }
        const endDay = new Date(end);
        endDay.setUTCHours(23, 59, 59, 999);
        return { from: start, to: endDay };
    }

    private nonCartWhere(alias: string): string {
        return `NOT (${alias}.status = :cartStatus AND ${alias}.paymentStatus = :cartUnpaid)`;
    }

    async getSummary(fromStr?: string, toStr?: string) {
        const { from, to } = this.resolveBounds(fromStr, toStr);
        const base = this.orderRepository
            .createQueryBuilder('o')
            .where('o.deletedAt IS NULL')
            .andWhere('o.createdAt BETWEEN :from AND :to', { from, to })
            .andWhere(this.nonCartWhere('o'), {
                cartStatus: OrderStatus.PENDING,
                cartUnpaid: PaymentStatus.UNPAID,
            });

        const orderCount = await base.clone().getCount();

        const revenueRow = await base
            .clone()
            .andWhere('o.paymentStatus = :paid', {
                paid: PaymentStatus.PAID,
            })
            .select('COALESCE(SUM(o.totalAmount), 0)', 'sum')
            .getRawOne<{ sum: string }>();

        const revenueTotal = parseFloat(revenueRow?.sum ?? '0') || 0;

        const paidCount = await base
            .clone()
            .andWhere('o.paymentStatus = :paid', {
                paid: PaymentStatus.PAID,
            })
            .getCount();

        const itemsSoldRow = await this.orderItemRepository
            .createQueryBuilder('oi')
            .innerJoin('oi.order', 'o')
            .select('COALESCE(SUM(oi.quantity), 0)', 'qty')
            .where('o.deletedAt IS NULL')
            .andWhere('o.createdAt BETWEEN :from AND :to', { from, to })
            .andWhere(this.nonCartWhere('o'), {
                cartStatus: OrderStatus.PENDING,
                cartUnpaid: PaymentStatus.UNPAID,
            })
            .getRawOne<{ qty: string }>();

        const itemsSold = parseInt(itemsSoldRow?.qty ?? '0', 10) || 0;

        const newProducts = await this.productRepository
            .createQueryBuilder('p')
            .where('p.deletedAt IS NULL')
            .andWhere('p.createdAt BETWEEN :from AND :to', { from, to })
            .getCount();

        const averageOrderValue = paidCount > 0 ? revenueTotal / paidCount : 0;

        return {
            from: from.toISOString(),
            to: to.toISOString(),
            orderCount,
            paidOrderCount: paidCount,
            revenueTotal,
            averageOrderValue,
            itemsSold,
            newProductsInPeriod: newProducts,
        };
    }

    async getOrdersByDay(fromStr?: string, toStr?: string) {
        const { from, to } = this.resolveBounds(fromStr, toStr);
        const rows = await this.orderRepository
            .createQueryBuilder('o')
            .select(
                `to_char(o.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')`,
                'date',
            )
            .addSelect('COUNT(o.id)', 'count')
            .where('o.deletedAt IS NULL')
            .andWhere('o.createdAt BETWEEN :from AND :to', { from, to })
            .andWhere(this.nonCartWhere('o'), {
                cartStatus: OrderStatus.PENDING,
                cartUnpaid: PaymentStatus.UNPAID,
            })
            .groupBy(`to_char(o.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')`)
            .orderBy(
                `to_char(o.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')`,
                'ASC',
            )
            .getRawMany<{ date: string; count: string }>();

        return {
            from: from.toISOString(),
            to: to.toISOString(),
            series: rows.map((r) => ({
                date: r.date,
                orders: parseInt(r.count, 10) || 0,
            })),
        };
    }

    async getRevenueByDay(fromStr?: string, toStr?: string) {
        const { from, to } = this.resolveBounds(fromStr, toStr);
        const rows = await this.orderRepository
            .createQueryBuilder('o')
            .select(
                `to_char(o.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')`,
                'date',
            )
            .addSelect('COALESCE(SUM(o.totalAmount), 0)', 'revenue')
            .where('o.deletedAt IS NULL')
            .andWhere('o.createdAt BETWEEN :from AND :to', { from, to })
            .andWhere(this.nonCartWhere('o'), {
                cartStatus: OrderStatus.PENDING,
                cartUnpaid: PaymentStatus.UNPAID,
            })
            .andWhere('o.paymentStatus = :paid', {
                paid: PaymentStatus.PAID,
            })
            .groupBy(`to_char(o.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')`)
            .orderBy(
                `to_char(o.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')`,
                'ASC',
            )
            .getRawMany<{ date: string; revenue: string }>();

        return {
            from: from.toISOString(),
            to: to.toISOString(),
            series: rows.map((r) => ({
                date: r.date,
                revenue: parseFloat(r.revenue) || 0,
            })),
        };
    }

    async getOrderStatusBreakdown(fromStr?: string, toStr?: string) {
        const { from, to } = this.resolveBounds(fromStr, toStr);
        const rows = await this.orderRepository
            .createQueryBuilder('o')
            .select('o.status', 'status')
            .addSelect('COUNT(o.id)', 'count')
            .where('o.deletedAt IS NULL')
            .andWhere('o.createdAt BETWEEN :from AND :to', { from, to })
            .andWhere(this.nonCartWhere('o'), {
                cartStatus: OrderStatus.PENDING,
                cartUnpaid: PaymentStatus.UNPAID,
            })
            .groupBy('o.status')
            .getRawMany<{ status: string; count: string }>();

        return {
            from: from.toISOString(),
            to: to.toISOString(),
            breakdown: rows.map((r) => ({
                status: r.status,
                count: parseInt(r.count, 10) || 0,
            })),
        };
    }

    async getTopProducts(fromStr?: string, toStr?: string, limit = 8) {
        const { from, to } = this.resolveBounds(fromStr, toStr);
        const rows = await this.orderItemRepository
            .createQueryBuilder('oi')
            .innerJoin('oi.order', 'o')
            .select('oi.productId', 'productId')
            .addSelect('MAX(oi.productName)', 'productName')
            .addSelect('SUM(oi.quantity)', 'quantity')
            .addSelect('SUM(oi.subtotal)', 'revenue')
            .where('o.deletedAt IS NULL')
            .andWhere('o.createdAt BETWEEN :from AND :to', { from, to })
            .andWhere(this.nonCartWhere('o'), {
                cartStatus: OrderStatus.PENDING,
                cartUnpaid: PaymentStatus.UNPAID,
            })
            .groupBy('oi.productId')
            .orderBy('SUM(oi.subtotal)', 'DESC')
            .limit(limit)
            .getRawMany<{
                productId: string;
                productName: string;
                quantity: string;
                revenue: string;
            }>();

        return {
            from: from.toISOString(),
            to: to.toISOString(),
            items: rows.map((r) => ({
                productId: parseInt(r.productId, 10),
                productName: r.productName,
                quantity: parseInt(r.quantity, 10) || 0,
                revenue: parseFloat(r.revenue) || 0,
            })),
        };
    }

    async getProductsCreatedByDay(fromStr?: string, toStr?: string) {
        const { from, to } = this.resolveBounds(fromStr, toStr);
        const rows = await this.productRepository
            .createQueryBuilder('p')
            .select(
                `to_char(p.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')`,
                'date',
            )
            .addSelect('COUNT(p.id)', 'count')
            .where('p.deletedAt IS NULL')
            .andWhere('p.createdAt BETWEEN :from AND :to', { from, to })
            .groupBy(`to_char(p.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')`)
            .orderBy(
                `to_char(p.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD')`,
                'ASC',
            )
            .getRawMany<{ date: string; count: string }>();

        return {
            from: from.toISOString(),
            to: to.toISOString(),
            series: rows.map((r) => ({
                date: r.date,
                products: parseInt(r.count, 10) || 0,
            })),
        };
    }

    async getRevenueByCategory(fromStr?: string, toStr?: string, limit = 8) {
        const { from, to } = this.resolveBounds(fromStr, toStr);
        const rows = await this.orderItemRepository
            .createQueryBuilder('oi')
            .innerJoin('oi.order', 'o')
            .innerJoin('oi.product', 'p')
            .innerJoin('p.category', 'c')
            .select('c.id', 'categoryId')
            .addSelect('c.name', 'categoryName')
            .addSelect('SUM(oi.subtotal)', 'revenue')
            .where('o.deletedAt IS NULL')
            .andWhere('p.deletedAt IS NULL')
            .andWhere('c.deletedAt IS NULL')
            .andWhere('o.createdAt BETWEEN :from AND :to', { from, to })
            .andWhere(this.nonCartWhere('o'), {
                cartStatus: OrderStatus.PENDING,
                cartUnpaid: PaymentStatus.UNPAID,
            })
            .groupBy('c.id')
            .addGroupBy('c.name')
            .orderBy('SUM(oi.subtotal)', 'DESC')
            .limit(limit)
            .getRawMany<{
                categoryId: string;
                categoryName: string;
                revenue: string;
            }>();

        return {
            from: from.toISOString(),
            to: to.toISOString(),
            items: rows.map((r) => ({
                categoryId: parseInt(r.categoryId, 10),
                categoryName: r.categoryName,
                revenue: parseFloat(r.revenue) || 0,
            })),
        };
    }
}
