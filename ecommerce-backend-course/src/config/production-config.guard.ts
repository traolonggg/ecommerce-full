/**
 * Validates that every secret required to run safely in production is
 * present before the application is allowed to start listening for
 * requests.
 *
 * This does NOT replace `env.validation.ts` (Zod schema validated on every
 * boot, in every environment). It adds a stricter check that only applies
 * when `NODE_ENV=production`: a value that is merely optional in
 * development (e.g. `SMTP_USER`) becomes mandatory in production.
 *
 * This class is intentionally a plain, framework-agnostic utility (not a
 * NestJS `CanActivate` guard/decorator) so it can run once during
 * bootstrap, before the Nest application starts listening, and be unit
 * tested without spinning up the DI container.
 */

/**
 * Minimal shape required to read environment values. Satisfied by
 * `ConfigService` from `@nestjs/config`, but kept narrow so tests can pass
 * a plain object instead of constructing a real `ConfigService`.
 */
export interface EnvConfigReader {
    get(key: string): string | undefined | null;
}

/**
 * Secrets that MUST be set to a non-empty value when `NODE_ENV=production`.
 * Keep in sync with `design.md` section "1. ProductionConfigGuard".
 */
export const REQUIRED_PRODUCTION_ENV_VARS = [
    'BETTER_AUTH_SECRET',
    'SUPABASE_SERVICE_ROLE_KEY',
    'SMTP_USER',
    'SMTP_PASS',
    'PAYOS_CHECKSUM_KEY',
    'DB_PASSWORD',
] as const;

export type RequiredProductionEnvVar =
    (typeof REQUIRED_PRODUCTION_ENV_VARS)[number];

/** Thrown when one or more required production secrets are missing. */
export class MissingProductionSecretsError extends Error {
    constructor(public readonly missingVariables: readonly string[]) {
        super(MissingProductionSecretsError.buildMessage(missingVariables));
        this.name = 'MissingProductionSecretsError';
    }

    private static buildMessage(missingVariables: readonly string[]): string {
        return (
            `Cannot start application in production: missing required ` +
            `environment variable(s): ${missingVariables.join(', ')}. ` +
            `Set ${missingVariables.length > 1 ? 'these values' : 'this value'} ` +
            `via the process environment or a secret manager before starting ` +
            `the application in production.`
        );
    }
}

/**
 * Free/personal email domains that must never back the transactional
 * `Dịch vụ gửi email` in production (Requirement 2.2). Deliberately a short,
 * explicit denylist rather than a heuristic — keeps the check predictable
 * and easy to extend via code review.
 */
export const PERSONAL_EMAIL_DOMAINS = [
    'gmail.com',
    'yahoo.com',
    'outlook.com',
    'hotmail.com',
    'icloud.com',
] as const;

/**
 * Thrown when `SMTP_USER` resolves to an address on a known free/personal
 * email domain while running in production.
 */
export class PersonalEmailProviderError extends Error {
    constructor(
        public readonly envVar: string,
        public readonly domain: string,
    ) {
        super(PersonalEmailProviderError.buildMessage(envVar, domain));
        this.name = 'PersonalEmailProviderError';
    }

    private static buildMessage(envVar: string, domain: string): string {
        return (
            `Cannot start application in production: ${envVar} uses the ` +
            `free/personal email domain "${domain}". Configure a ` +
            `transactional email provider instead of a personal free ` +
            `email account before starting the application in production.`
        );
    }
}

function isBlank(value: string | undefined | null): boolean {
    return value === undefined || value === null || value.trim() === '';
}

/** Returns the lowercased domain part of an email address, or '' if none. */
function extractDomain(email: string): string {
    const atIndex = email.lastIndexOf('@');
    if (atIndex === -1 || atIndex === email.length - 1) {
        return '';
    }
    return email.slice(atIndex + 1).trim().toLowerCase();
}

export class ProductionConfigGuard {
    /**
     * Verifies that all `requiredVars` resolve to a non-empty value when the
     * resolved `NODE_ENV` is `production`. No-op for any other environment.
     *
     * @throws {MissingProductionSecretsError} naming every missing variable
     * (not just the first one found) when running in production.
     */
    static assert(
        config: EnvConfigReader,
        requiredVars: readonly string[] = REQUIRED_PRODUCTION_ENV_VARS,
    ): void {
        const nodeEnv = config.get('NODE_ENV');
        if (nodeEnv !== 'production') {
            return;
        }

        const missingVariables = requiredVars.filter((name) =>
            isBlank(config.get(name)),
        );

        if (missingVariables.length > 0) {
            throw new MissingProductionSecretsError(missingVariables);
        }
    }

    /**
     * Verifies that the email account configured via `envVar` (default
     * `SMTP_USER`) is not on a known free/personal email domain when the
     * resolved `NODE_ENV` is `production`. No-op for any other environment.
     *
     * Kept as a separate method (rather than folded into `assert`) because
     * it validates the *shape* of a present value, not its presence —
     * mixing the two would force `MissingProductionSecretsError`'s
     * "list every missing variable" message to also describe invalid
     * values, muddying both error shapes. `main.ts` calls this right after
     * `assert()` so both checks still run at bootstrap, before the
     * application opens a port.
     *
     * Silently no-ops when `envVar` is blank or not a well-formed
     * `local@domain` address — `assert()` is already responsible for
     * rejecting a blank `SMTP_USER` in production.
     *
     * Can be explicitly bypassed by setting `ALLOW_PERSONAL_EMAIL_PROVIDER=true`.
     * This is an intentional, visible escape hatch (e.g. for small projects
     * using a personal Gmail account as the transactional sender) rather
     * than silently removing the check — it still shows up in the
     * environment/deploy config as a deliberate, reviewable choice.
     *
     * @throws {PersonalEmailProviderError} when the configured address's
     * domain matches an entry in `personalDomains`.
     */
    static assertEmailProviderIsNotPersonal(
        config: EnvConfigReader,
        envVar: string = 'SMTP_USER',
        personalDomains: readonly string[] = PERSONAL_EMAIL_DOMAINS,
    ): void {
        const nodeEnv = config.get('NODE_ENV');
        if (nodeEnv !== 'production') {
            return;
        }

        if (String(config.get('ALLOW_PERSONAL_EMAIL_PROVIDER')).toLowerCase() === 'true') {
            return;
        }

        const value = config.get(envVar);
        if (isBlank(value)) {
            return;
        }

        const domain = extractDomain(value as string);
        if (domain && personalDomains.includes(domain)) {
            throw new PersonalEmailProviderError(envVar, domain);
        }
    }
}
