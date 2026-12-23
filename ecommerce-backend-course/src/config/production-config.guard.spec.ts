import {
    ProductionConfigGuard,
    MissingProductionSecretsError,
    PersonalEmailProviderError,
    REQUIRED_PRODUCTION_ENV_VARS,
    EnvConfigReader,
} from './production-config.guard';

const ALL_SECRETS_PRESENT: Record<string, string> = {
    BETTER_AUTH_SECRET: 'better-auth-secret-value',
    SUPABASE_SERVICE_ROLE_KEY: 'supabase-service-role-key-value',
    SMTP_USER: 'smtp-user@example.com',
    SMTP_PASS: 'smtp-pass-value',
    PAYOS_CHECKSUM_KEY: 'payos-checksum-key-value',
    DB_PASSWORD: 'db-password-value',
};

const mockConfig = (
    values: Record<string, string | undefined>,
): EnvConfigReader => ({
    get: jest.fn((key: string) => values[key]),
});

describe('ProductionConfigGuard', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('when NODE_ENV=production', () => {
        it('does not throw when all required secrets are present', () => {
            const config = mockConfig({
                NODE_ENV: 'production',
                ...ALL_SECRETS_PRESENT,
            });

            expect(() => ProductionConfigGuard.assert(config)).not.toThrow();
        });

        it.each(REQUIRED_PRODUCTION_ENV_VARS)(
            'throws MissingProductionSecretsError naming %s when only it is missing',
            (missingVar) => {
                const values = {
                    NODE_ENV: 'production',
                    ...ALL_SECRETS_PRESENT,
                    [missingVar]: undefined,
                };
                const config = mockConfig(values);

                let caught: unknown;
                try {
                    ProductionConfigGuard.assert(config);
                } catch (error) {
                    caught = error;
                }

                expect(caught).toBeInstanceOf(MissingProductionSecretsError);
                const error = caught as MissingProductionSecretsError;
                expect(error.missingVariables).toEqual([missingVar]);
                expect(error.message).toContain(missingVar);
            },
        );

        it('throws MissingProductionSecretsError listing every missing variable when multiple are missing', () => {
            const config = mockConfig({
                NODE_ENV: 'production',
                ...ALL_SECRETS_PRESENT,
                SMTP_USER: undefined,
                SMTP_PASS: '',
                DB_PASSWORD: '   ',
            });

            let caught: unknown;
            try {
                ProductionConfigGuard.assert(config);
            } catch (error) {
                caught = error;
            }

            expect(caught).toBeInstanceOf(MissingProductionSecretsError);
            const error = caught as MissingProductionSecretsError;
            expect(error.missingVariables).toEqual([
                'SMTP_USER',
                'SMTP_PASS',
                'DB_PASSWORD',
            ]);
            expect(error.message).toContain('SMTP_USER');
            expect(error.message).toContain('SMTP_PASS');
            expect(error.message).toContain('DB_PASSWORD');
        });
    });

    describe('when NODE_ENV is not production', () => {
        it('does not throw even when every required secret is missing', () => {
            const config = mockConfig({ NODE_ENV: 'development' });

            expect(() => ProductionConfigGuard.assert(config)).not.toThrow();
        });

        it('does not throw when NODE_ENV is unset', () => {
            const config = mockConfig({});

            expect(() => ProductionConfigGuard.assert(config)).not.toThrow();
        });
    });
});

describe('ProductionConfigGuard.assertEmailProviderIsNotPersonal', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    it.each(['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com'])(
        'throws PersonalEmailProviderError when SMTP_USER is on %s in production',
        (personalDomain) => {
            const config = mockConfig({
                NODE_ENV: 'production',
                SMTP_USER: `shop.orders@${personalDomain}`,
            });

            let caught: unknown;
            try {
                ProductionConfigGuard.assertEmailProviderIsNotPersonal(config);
            } catch (error) {
                caught = error;
            }

            expect(caught).toBeInstanceOf(PersonalEmailProviderError);
            const error = caught as PersonalEmailProviderError;
            expect(error.domain).toBe(personalDomain);
            expect(error.message).toContain('SMTP_USER');
            expect(error.message).toContain(personalDomain);
        },
    );

    it('does not throw when SMTP_USER is on a non-personal domain in production', () => {
        const config = mockConfig({
            NODE_ENV: 'production',
            SMTP_USER: 'no-reply@sendgrid-managed-domain.com',
        });

        expect(() =>
            ProductionConfigGuard.assertEmailProviderIsNotPersonal(config),
        ).not.toThrow();
    });

    it('does not throw when SMTP_USER is on a personal domain outside production', () => {
        const config = mockConfig({
            NODE_ENV: 'development',
            SMTP_USER: 'shop.orders@gmail.com',
        });

        expect(() =>
            ProductionConfigGuard.assertEmailProviderIsNotPersonal(config),
        ).not.toThrow();
    });

    it('does not throw when SMTP_USER is blank in production (left to assert())', () => {
        const config = mockConfig({
            NODE_ENV: 'production',
            SMTP_USER: undefined,
        });

        expect(() =>
            ProductionConfigGuard.assertEmailProviderIsNotPersonal(config),
        ).not.toThrow();
    });
});
