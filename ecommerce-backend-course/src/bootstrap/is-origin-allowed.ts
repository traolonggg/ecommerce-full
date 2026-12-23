/**
 * Pure CORS allow/deny decision.
 *
 * - No origin (e.g. same-origin or non-browser requests) is always allowed.
 * - Otherwise, allowed if and only if the origin is present verbatim in the
 *   allowlist (exact match, no wildcard/subdomain matching).
 *
 * Validates: Requirements 7.1
 */
export function isOriginAllowed(
    origin: string | undefined,
    allowlist: string[],
): boolean {
    if (origin === undefined) {
        return true;
    }
    return allowlist.includes(origin);
}
