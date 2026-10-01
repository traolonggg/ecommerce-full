---
name: enterprise-refactor-2026-05
description: Enterprise-grade NestJS refactor completed May 2026 — config layer, Pino logging, entity migration, core/shared structure
metadata:
    type: project
---

Enterprise refactor completed 2026-05-28. All 9 steps done, build passes, 23 unit tests pass.

**Why:** Bring codebase to enterprise standards per NESTJS_ENTERPRISE_BEST_PRACTICES.md.

**What changed:**

- `src/config/` — Zod env validation + namespaced configs (app, database, redis, throttler)
- `src/config/database/` — TypeOrmOptionsFactory + autoLoadEntities pattern
- `src/config/logger/` — nestjs-pino LoggerModule (pino-pretty in dev)
- `src/bootstrap/` — setup-app.ts + setup-swagger.ts extracted from main.ts
- `src/app/*/entities/` — all 27 entities moved here; `src/entities/*.entity.ts` = re-export stubs
- `src/core/` — canonical location for filters, guards, decorators, interceptors, middleware
- `src/shared/` — canonical location for helpers, constants, utils
- Old paths (`src/filters/`, `src/guards/`, `src/helpers/`, etc.) = re-export stubs (backward-compatible)
- Correlation-ID middleware on all routes
- enableShutdownHooks() added
- console.log replaced with Logger in all guards + OrderService
- Unit tests: src/app/coupon/coupon.service.spec.ts (17 tests), src/app/auth/auth.service.spec.ts (6 tests)

**How to apply:** All existing service imports still work via re-export chain. Canonical files are in core/ and shared/.
