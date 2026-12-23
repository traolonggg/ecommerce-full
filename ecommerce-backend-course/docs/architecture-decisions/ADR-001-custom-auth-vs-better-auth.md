# ADR-001: Custom Auth vs Better Auth

**Status:** Accepted

**Date:** 2024-12-22

**Context:**

The UsecaseReport.txt document mentions Better Auth as the authentication solution, but the codebase implements a custom JWT-based authentication system using NestJS Passport and custom session management.

**Decision:**

We decided to keep the custom authentication implementation rather than migrating to Better Auth.

**Rationale:**

1. **Full Control:** Custom auth gives complete control over session management, allowing tight integration with the token blacklist mechanism (UC11.3).

2. **Existing Integration:** The current system is deeply integrated with:
   - Guest user sessions (via Redis)
   - User accounts with multiple providers (credential, Google OAuth)
   - Session-based authentication with cookie support

3. **Token Revocation:** Implementing token blacklist with Redis is straightforward in the custom solution. Better Auth would require additional configuration.

4. **Migration Cost:** Migrating to Better Auth would require:
   - Restructuring database schema
   - Updating all auth-related endpoints
   - Testing authentication flows extensively
   - Potential breaking changes for frontend

**Consequences:**

**Positive:**
- Better integration with token blacklist (UC11.3)
- Full control over session lifecycle
- No third-party dependency for core authentication
- Easier to customize for business requirements

**Negative:**
- More maintenance burden (security updates, bug fixes)
- Need to implement features that Better Auth provides out-of-the-box
- Deviation from original specification document

**Implementation Notes:**

The custom auth system uses:
- `SessionAuthService` for session resolution
- `AuthGuard` for route protection with role-based access control
- `TokenBlacklistService` for token revocation
- Redis for session storage and blacklist
- PostgreSQL for user and account persistence

**Alternatives Considered:**

1. **Migrate to Better Auth:** Rejected due to high migration cost and existing integration complexity.
2. **Hybrid Approach:** Use Better Auth client-side, custom auth server-side. Rejected due to inconsistency.

**Related:**
- UC02.x (Authentication use cases)
- UC11.3 (Token revocation)
- ADR-003 (Stock Restoration Strategy)
