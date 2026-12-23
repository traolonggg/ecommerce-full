# Implementation Plan

## Overview

Checklist triển khai 8 nhóm yêu cầu trong `requirements.md` theo thiết kế ở `design.md`. Các task độc lập (nhóm 1–7) có thể làm song song; nhóm 8 (CI gating) phụ thuộc vào việc các test ở nhóm 1–7 đã tồn tại.

## Tasks

- [x] 1. Production config guard (Requirement 1)
  - [x] 1.1 Implement `ProductionConfigGuard` in `src/config/production-config.guard.ts`: when `NODE_ENV=production`, verify `BETTER_AUTH_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `SMTP_USER`, `SMTP_PASS`, `PAYOS_CHECKSUM_KEY`, `DB_PASSWORD` are all non-empty; throw a descriptive error naming every missing variable
    - _Requirements: 1.2, 1.3_
  - [x] 1.2 Wire the guard into `src/main.ts` bootstrap, before `app.listen`, so a missing secret halts startup with no open port
    - _Requirements: 1.2, 1.3_
  - [x] 1.3 Write example tests for `ProductionConfigGuard`: all secrets present passes, each secret individually missing throws with that variable's name in the message, non-production mode never throws
    - _Requirements: 1.2, 1.3_
  - [ ]* 1.4 Add a secret-scanning step (e.g. `gitleaks`) to CI, run on every push, failing the job if a secret-shaped string is detected in tracked files
    - _Requirements: 1.1_

- [x] 2. Email delivery safety wrapper (Requirement 2)
  - [x] 2.1 Implement `sendEmailSafely(fn, context)` in `src/app/email/email-safe.wrapper.ts`: await `fn()` inside try/catch, log errors at `error` level with `context`, never rethrow
    - _Requirements: 2.3, 2.4_
  - [x] 2.2 Migrate every business call site that sends email (email verification, password reset, order confirmation, payment invoice) to call `sendEmailSafely` instead of `EmailService` directly
    - _Requirements: 2.4_
  - [x] 2.3 Write a config check (unit test) rejecting known personal-email domains (e.g. `gmail.com`) for `SMTP_USER` when `NODE_ENV=production`
    - _Requirements: 2.2_
  - [x] 2.4 Property test for Property 1 (fast-check, >=100 runs): generate arbitrary business operations that send email as a side effect and arbitrary email-service failure modes; assert the operation always completes successfully and no error escapes `sendEmailSafely`
    - _Requirements: 2.4_

- [x] 3. Idempotent product image upload (Requirement 3)
  - [x] 3.1 Add nullable `idempotency_key` column with a unique index to `product_images` via TypeORM migration
    - _Requirements: 3.3_
  - [x] 3.2 Accept an optional `Idempotency-Key` request header in `ProductImageController.uploadAndCreate` and pass it through to the service layer
    - _Requirements: 3.3_
  - [x] 3.3 Update `ProductImageService.createProductImageFromUpload`: if a record with the same `idempotency_key` and `productId` already exists, return it instead of creating a new row
    - _Requirements: 3.3_
  - [x] 3.4 Property test for Property 2 (fast-check, >=100 runs): generate arbitrary sequences of upload attempts (mixed transient failures and retries, with and without idempotency keys) for a product; assert at most one `isPrimary = true` row exists afterward
    - _Requirements: 3.3_

- [x] 4. Category reference validation and integrity tooling (Requirement 4)
  - [x] 4.1 In `ProductService.create` and `ProductService.update`, look up `categoryId` against `categoryRepository` filtering `deletedAt IS NULL`; reject with `apiBadRequest('errors.product.invalidCategory')` when not found
    - _Requirements: 4.1, 4.2_
  - [x] 4.2 Add `errors.product.invalidCategory` translations to `en/errors.json` and `vi/errors.json`
    - _Requirements: 4.2_
  - [x] 4.3 Property test for Property 3 (fast-check, >=100 runs): generate arbitrary `categoryId` values (existing, soft-deleted, never-existed, zero, negative, out-of-range); assert acceptance if and only if a non-deleted category with that id exists
    - _Requirements: 4.1, 4.2_
  - [x] 4.4 Build `scripts/check-relational-integrity.ts`: query products whose `category_id` has no matching non-deleted category, print a JSON report to stdout
    - _Requirements: 4.3_
  - [x] 4.5 Property test for Property 4 (fast-check, >=100 runs): generate arbitrary product/category fixture states; assert the script's reported product set exactly equals a direct reference SQL computation over the same fixture
    - _Requirements: 4.3_

**Checkpoint:** Run `npm test` and confirm tasks 1-4 are green with no regressions before continuing to cross-cutting concerns (health, CORS, logging, CI).

- [x] 5. Health check endpoint (Requirement 8)
  - [x] 5.1 Create `HealthModule`/`HealthController` exposing public `GET /api/v1/health`
    - _Requirements: 8.1_
  - [x] 5.2 Implement parallel checks (`Promise.allSettled`) against PostgreSQL (`SELECT 1`), Redis (`PING`), and Supabase Storage (`listBuckets`); aggregate into `{ status: 'ok' | 'degraded', dependencies: {...} }`, returning HTTP 503 when `degraded`
    - _Requirements: 8.1, 8.2_
  - [x] 5.3 Example test: all three dependencies healthy returns HTTP 200 with `status: 'ok'`
    - _Requirements: 8.1_
  - [x] 5.4 Property test for Property 7 (fast-check, >=100 runs): generate every non-empty subset of {Postgres, Redis, Storage} as failing; assert the endpoint never reports `status: 'ok'` / HTTP 200 for any such subset
    - _Requirements: 8.2_
  - [x] 5.5 Write `docs/ROLLBACK_PROCEDURE.md` describing the rollback steps for a failed production deployment
    - _Requirements: 8.3_

- [ ] 6. CORS allowlist and log redaction hardening (Requirement 7)
  - [x] 6.1 Extract the Origin-allow decision in `setup-app.ts` into an exported pure function `isOriginAllowed(origin, allowlist)` so it can be unit/property tested directly
    - _Requirements: 7.1_
  - [x] 6.2 Property test for Property 5 (fast-check, >=100 runs): generate arbitrary Origin strings (exact matches, near-miss subdomains, scheme/port variations, empty, malformed) against a fixed allowlist; assert the function allows if and only if the origin is present verbatim in the allowlist
    - _Requirements: 7.1_
  - [x] 6.3 Configure pino logger redaction paths (e.g. `req.body.password`, `req.headers.authorization`, session token fields) in `src/config/logger/logger.module.ts`
    - _Requirements: 7.3_
  - [ ] 6.4 Property test for Property 6 (fast-check, >=100 runs): generate arbitrary request payloads embedding sentinel secret-shaped values at varying field names/positions; assert no emitted log line contains the raw sentinel value
    - _Requirements: 7.3_
  - [ ]* 6.5 Write an integration test enumerating all public (non-admin) controllers/routes and asserting each has the throttler guard applied
    - _Requirements: 7.2_

- [ ] 7. Documentation deliverables (Requirements 2.1, 2.2, 3.1, 6)
  - [x] 7.1 Write `docs/USE_CASE_COMPLIANCE.md` listing all 39 use cases from `UsecaseReport.txt` with a status column (verified / intentional deviation with reason / needs fix), building on the findings already recorded in `SPEC_FIX_UC_GAPS.md`
    - _Requirements: 6.1, 6.2_
  - [ ] 7.2 Resolve or explicitly re-classify any remaining "needs fix" rows in `docs/USE_CASE_COMPLIANCE.md` until none remain before production deployment
    - _Requirements: 6.3_
  - [ ] 7.3 Write `docs/PRODUCTION_OPS_CHECKLIST.md` covering: chosen transactional email provider and its send limits (2.1), confirmation that it is not a personal free account (2.2), and the storage provider's anti-data-loss configuration (backups/retention) (3.1)
    - _Requirements: 2.1, 2.2, 3.1_

- [ ] 8. CI/CD pipeline gating (Requirement 5)
  - [ ] 8.1 Add a `test` job to `.github/workflows/deploy.yml` running `npm ci`, `npm run build`, `npm test`, `npm run test:e2e`
    - _Requirements: 5.1, 5.2_
  - [ ] 8.2 Add `needs: [test]` to the existing `deploy` job so it only runs after `test` succeeds
    - _Requirements: 5.2, 5.3_
  - [ ] 8.3 Verify the pipeline blocks deployment by temporarily introducing a failing test on a throwaway branch and confirming the `deploy` job does not run
    - _Requirements: 5.3_

**Checkpoint:** Full test suite (unit + property + e2e) green, `docs/USE_CASE_COMPLIANCE.md` has zero "needs fix" rows, and the CI pipeline demonstrably blocks on failing tests — these together satisfy the production-readiness gate defined in `requirements.md`.

## Notes

- Ngôn ngữ triển khai: TypeScript (NestJS backend, đã xác định từ codebase hiện có).
- Thư viện property-based testing: `fast-check`, tích hợp với Jest đã có sẵn, mỗi property chạy tối thiểu 100 lần lặp.
- Task đánh dấu `*` là tùy chọn (optional), có thể hoãn nếu thời gian hạn chế nhưng không chặn việc đạt các Requirement còn lại.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3", "1.4", "2.1", "2.2", "2.3", "2.4", "3.1", "3.2", "3.3", "3.4", "4.1", "4.2", "4.3", "4.4", "4.5", "5.1", "5.2", "5.3", "5.4", "5.5", "6.1", "6.2", "6.3", "6.4", "6.5", "7.1", "7.2", "7.3"] },
    { "id": 1, "tasks": ["8.1", "8.2", "8.3"] }
  ]
}
```
