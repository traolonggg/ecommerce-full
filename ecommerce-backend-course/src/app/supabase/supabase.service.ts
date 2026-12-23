import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService {
    private supabase: SupabaseClient | null = null;
    private readonly logger = new Logger(SupabaseService.name);

    constructor(private configService: ConfigService) {
        const supabaseUrl = this.configService.get<string>('SUPABASE_URL');
        // Prefer the server-only service-role key (bypasses storage RLS,
        // required for upload/delete). Falls back to the public anon key
        // for read-only setups where RLS allows it.
        const supabaseKey =
            this.configService.get<string>('SUPABASE_SERVICE_ROLE_KEY') ||
            this.configService.get<string>('SUPABASE_ANON_KEY');

        if (!supabaseUrl || !supabaseKey) {
            this.logger.warn(
                'Supabase integration disabled: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (or SUPABASE_ANON_KEY) not configured',
            );
            return;
        }

        this.supabase = createClient(supabaseUrl, supabaseKey, {
            auth: { persistSession: false },
        });
    }

    getBucketName(): string {
        return (
            this.configService.get<string>('SUPABASE_BUCKET_NAME') ||
            'product-images'
        );
    }

    getStoragePublicBaseUrl(): string {
        const base = this.configService.get<string>(
            'SUPABASE_STORAGE_PUBLIC_URL',
        );
        if (!base?.trim()) {
            throw new Error(
                'SUPABASE_STORAGE_PUBLIC_URL must be configured in environment variables',
            );
        }
        return base.trim().replace(/\/+$/, '');
    }

    getDefaultImagePath(): string {
        return (
            this.configService.get<string>('SUPABASE_DEFAULT_IMAGE_PATH') ||
            'default.png'
        );
    }

    getDefaultImageUrl(): string {
        return this.toPublicUrl(this.getDefaultImagePath());
    }

    toStoragePath(urlOrPath: string | null | undefined): string | null {
        if (urlOrPath == null || urlOrPath === '') {
            return urlOrPath ?? null;
        }

        const trimmed = urlOrPath.trim();
        if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
            return trimmed.replace(/^\/+/, '');
        }

        const base = this.getStoragePublicBaseUrl();
        if (trimmed === base) {
            return null;
        }
        const prefix = `${base}/`;
        if (trimmed.startsWith(prefix)) {
            return trimmed.slice(prefix.length).replace(/^\/+/, '') || null;
        }

        const legacyPath = this.extractPathFromSupabasePublicUrl(trimmed);
        if (legacyPath) {
            return legacyPath;
        }

        return trimmed;
    }

    toPublicUrl(path: string | null | undefined): string | null {
        if (path == null || path === '') {
            return path ?? null;
        }

        const trimmed = path.trim();
        if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
            return trimmed;
        }

        const base = this.getStoragePublicBaseUrl();
        const cleanPath = trimmed.replace(/^\/+/, '');
        return `${base}/${cleanPath}`;
    }

    private extractPathFromSupabasePublicUrl(url: string): string | null {
        const match = url.match(/\/storage\/v1\/object\/public\/[^/]+\/(.+)$/);
        return match?.[1] ?? null;
    }

    getClient(): SupabaseClient {
        if (!this.supabase) throw new Error('Supabase is not configured');
        return this.supabase;
    }

    async uploadFile(
        bucket: string,
        filePath: string,
        file: Buffer,
        contentType: string,
    ): Promise<{ data: any; error: any }> {
        if (!this.supabase) throw new Error('Supabase is not configured');
        const { data, error } = await this.supabase.storage
            .from(bucket)
            .upload(filePath, file, {
                contentType,
                upsert: false,
            });

        return { data, error };
    }

    async uploadMultipleFiles(
        bucket: string,
        files: Array<{
            path: string;
            file: Buffer;
            contentType: string;
        }>,
    ): Promise<Array<{ data: any; error: any }>> {
        const uploadPromises = files.map(({ path, file, contentType }) =>
            this.uploadFile(bucket, path, file, contentType),
        );

        return Promise.all(uploadPromises);
    }

    getPublicUrl(_bucket: string, filePath: string): string {
        return this.toPublicUrl(filePath);
    }

    async deleteFile(
        bucket: string,
        filePath: string,
    ): Promise<{ data: any; error: any }> {
        if (!this.supabase) throw new Error('Supabase is not configured');
        const { data, error } = await this.supabase.storage
            .from(bucket)
            .remove([filePath]);

        return { data, error };
    }

    async deleteMultipleFiles(
        bucket: string,
        filePaths: string[],
    ): Promise<{ data: any; error: any }> {
        if (!this.supabase) throw new Error('Supabase is not configured');
        const { data, error } = await this.supabase.storage
            .from(bucket)
            .remove(filePaths);

        return { data, error };
    }
}
