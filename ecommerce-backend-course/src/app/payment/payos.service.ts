import { Injectable, Logger } from '@nestjs/common';
import { apiInternalError } from '../../shared/helpers/api-i18n';
import { ConfigService } from '@nestjs/config';
import {
    PayOS,
    type PaymentLink,
    type CreatePaymentLinkRequest,
    type CreatePaymentLinkResponse,
    type Webhook,
    type WebhookData,
} from '@payos/node';

@Injectable()
export class PayosService {
    private readonly logger = new Logger(PayosService.name);
    private client: PayOS | null = null;
    private readonly returnUrl: string | undefined;
    private readonly cancelUrl: string | undefined;

    constructor(private readonly configService: ConfigService) {
        this.returnUrl = this.configService.get<string>('PAYOS_RETURN_URL');
        this.cancelUrl = this.configService.get<string>('PAYOS_CANCEL_URL');
        this.initializeClient();
    }

    private initializeClient(): void {
        const clientId = this.configService.get<string>('PAYOS_CLIENT_ID');
        const apiKey = this.configService.get<string>('PAYOS_API_KEY');
        const checksumKey =
            this.configService.get<string>('PAYOS_CHECKSUM_KEY');

        if (!clientId || !apiKey || !checksumKey) {
            this.logger.warn(
                'PayOS integration disabled: missing PAYOS_CLIENT_ID / PAYOS_API_KEY / PAYOS_CHECKSUM_KEY',
            );
            this.client = null;
            return;
        }

        this.client = new PayOS({
            clientId,
            apiKey,
            checksumKey,
        });
    }

    isEnabled(): boolean {
        return !!this.client;
    }

    getReturnUrl(): string {
        if (!this.returnUrl) {
            apiInternalError('errors.payment.returnUrlNotConfigured');
        }
        return this.returnUrl;
    }

    getCancelUrl(): string {
        if (!this.cancelUrl) {
            apiInternalError('errors.payment.cancelUrlNotConfigured');
        }
        return this.cancelUrl;
    }

    async createPaymentLink(
        payload: Omit<CreatePaymentLinkRequest, 'cancelUrl' | 'returnUrl'>,
    ): Promise<CreatePaymentLinkResponse> {
        if (!this.client) {
            apiInternalError('errors.payment.payosInternal');
        }

        const paymentPayload: CreatePaymentLinkRequest = {
            ...payload,
            cancelUrl: this.getCancelUrl(),
            returnUrl: this.getReturnUrl(),
        };

        try {
            return await this.client.paymentRequests.create(paymentPayload);
        } catch (err) {
            this.logger.error({
                msg: 'payos.createLink.failed',
                orderCode: payload.orderCode,
                error: (err as Error).message,
            });
            throw err;
        }
    }

    async getPaymentLink(
        identifier: number | string,
    ): Promise<PaymentLink | null> {
        if (!this.client) {
            return null;
        }

        try {
            if (typeof identifier === 'number') {
                return await this.client.paymentRequests.get(identifier);
            }
            return await this.client.paymentRequests.get(identifier);
        } catch (error) {
            this.logger.warn({
                msg: 'payos.getLink.failed',
                identifier,
                error: (error as Error).message,
            });
            return null;
        }
    }

    async verifyWebhook(payload: Webhook): Promise<WebhookData> {
        if (!this.client) {
            apiInternalError('errors.payment.payosInternal');
        }

        return this.client.webhooks.verify(payload);
    }
}
