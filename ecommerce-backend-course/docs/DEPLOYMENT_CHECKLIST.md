# Pre-Production Deployment Checklist

This document provides a comprehensive checklist for deploying the e-commerce backend to production after implementing critical use case fixes.

## Overview

**Implementation Date**: 2024
**Version**: 1.0.0
**Critical Features**: Distributed locking, stock restoration, token blacklist, password management, order state machine

---

## 1. Dependencies Installation

### Required Dependencies
```bash
cd ecommerce-backend-course
npm install bcrypt @types/bcrypt
npm install
```

**Verification**:
```bash
npm list bcrypt
npm list ioredis
```

**Expected Output**: Both packages should show installed versions without errors.

---

## 2. Environment Configuration

### Required Environment Variables

#### Redis Configuration (CRITICAL)
```env
# Option 1: Redis URL (recommended for cloud services)
REDIS_URL=redis://username:password@host:port

# Option 2: Individual parameters
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password
```

#### Authentication
```env
BETTER_AUTH_SECRET=your-secret-key-min-32-chars
BETTER_AUTH_URL=https://your-domain.com
```

#### Database
```env
DB_HOST=your-db-host
DB_PORT=5432
DB_USERNAME=your-db-user
DB_PASSWORD=your-db-password
DB_NAME=ecommerce
DB_SYNCHRONIZE=false  # MUST be false in production
```

#### Payment Integration
```env
PAYOS_CLIENT_ID=your-payos-client-id
PAYOS_API_KEY=your-payos-api-key
PAYOS_CHECKSUM_KEY=your-payos-checksum-key
PAYOS_RETURN_URL=https://your-domain.com/payment/success
PAYOS_CANCEL_URL=https://your-domain.com/payment/cancel
```

### Environment Validation

Run environment validation:
```bash
npm run build
```

**Expected**: Build should succeed. If validation fails, error messages will indicate missing or invalid environment variables.

---

## 3. Database Migrations

### Pre-Migration Checklist
- [ ] Database backup completed
- [ ] Database connection verified
- [ ] Migration scripts reviewed

### Run Migrations
```bash
# Check migration status
npm run typeorm migration:show

# Run pending migrations
npm run typeorm migration:run

# Verify migration success
npm run typeorm migration:show
```

**Critical Tables to Verify**:
- `product_variant` - `stock_quantity` column exists
- `order` - All status values supported
- `session` - Session table exists (for token blacklist)
- `account` - `password` column exists

---

## 4. Redis Configuration

### Verify Redis Connection

Create test script `test-redis.ts`:
```typescript
import { RedisService } from './src/shared/services/redis.service';
import { ConfigService } from '@nestjs/config';

async function testRedis() {
    const config = new ConfigService();
    const redis = new RedisService(config);
    
    // Test connection
    await redis.set('test-key', 'test-value');
    const value = await redis.get('test-key');
    console.log('Redis test:', value === 'test-value' ? 'PASSED' : 'FAILED');
    
    // Test distributed lock
    const lockToken = await redis.set('test-lock', 'token1', 'NX', 'PX', 10000);
    console.log('Lock test:', lockToken === 'OK' ? 'PASSED' : 'FAILED');
    
    // Cleanup
    await redis.del('test-key', 'test-lock');
    await redis.quit();
}

testRedis().catch(console.error);
```

Run test:
```bash
npx ts-node test-redis.ts
```

**Expected Output**:
```
Redis test: PASSED
Lock test: PASSED
```

---

## 5. Service Registration Verification

### Verify Module Imports

**Check SharedModule (Global)**:
```typescript
// src/shared/shared.module.ts
@Global()
@Module({
  providers: [RedisService],
  exports: [RedisService],
})
export class SharedModule {}
```

**Check SessionModule**:
```typescript
// src/app/session/session.module.ts
@Module({
  providers: [SessionService, TokenBlacklistService],
  exports: [SessionService, TokenBlacklistService],
})
export class SessionModule {}
```

**Check AppModule**:
```typescript
// src/app.module.ts
@Module({
  imports: [
    ConfigModule.forRoot({ validate: validateEnv }),
    SharedModule,  // Global - provides RedisService
    SessionModule, // Provides TokenBlacklistService
    PaymentModule, // Imports SessionModule
    // ... other modules
  ],
})
```

**Verification**:
```bash
npm run build
```

If service injection fails, build will show DI errors like:
```
Nest can't resolve dependencies of PaymentService (?, ProductVariantRepository, ...)
```

---

## 6. Security Hardening

### Password Hashing
- [ ] Verify `AccountService.changePassword()` uses `bcrypt.hash()`
- [ ] Verify `AccountService.validatePassword()` uses `bcrypt.compare()`
- [ ] Confirm no plain text passwords in code

### Token Management
- [ ] Verify `AuthGuard` checks token blacklist
- [ ] Confirm logout endpoint calls `TokenBlacklistService.addToBlacklist()`
- [ ] Test session revocation flow

### Input Validation
- [ ] Review all DTOs have class-validator decorators
- [ ] Test boundary values (min/max quantity, prices)
- [ ] Verify SQL injection protection (parameterized queries)

---

## 7. Testing

### Unit Tests
```bash
npm run test
```

**Expected**: All existing tests pass. No new test failures.

### E2E Tests
```bash
npm run test:e2e
```

**Critical Flows to Test**:
1. Concurrent checkout (distributed locking)
2. Order cancellation (stock restoration)
3. Password change
4. Token blacklist
5. Order state machine transitions

**Note**: `test/critical-flows.e2e-spec.ts` contains placeholder tests. Complete implementation requires:
- Test database setup
- Authentication helpers
- Product/order factory functions

### Manual Testing

#### Test Distributed Locking
1. Create product variant with stock = 1
2. Open 2 browser tabs
3. Add same product to cart in both tabs
4. Click "Checkout" simultaneously
5. **Expected**: Only 1 checkout succeeds, other shows "Insufficient stock"

#### Test Stock Restoration
1. Create order with items
2. Record stock quantities
3. Cancel order via `POST /orders/:id/cancel`
4. **Expected**: Stock restored to original quantities

#### Test Token Blacklist
1. Login to get session token
2. Access protected endpoint → Success
3. Logout
4. Try same protected endpoint with same token → 401 Unauthorized
5. **Expected**: Error message "This session token has been revoked"

#### Test Password Change
1. Login with current password
2. `POST /account/change-password` with valid passwords
3. Logout
4. Login with new password → Success
5. Login with old password → Fail
6. **Expected**: Can only login with new password

#### Test Order State Machine
1. Create order (PENDING)
2. Try `PENDING → SHIPPING` (skip CONFIRMED) → 400 Bad Request
3. Try valid transition `PENDING → CONFIRMED` → Success
4. Try `CONFIRMED → PENDING` (backward) → 400 Bad Request
5. **Expected**: Only valid transitions allowed

---

## 8. Monitoring Setup

### Application Logs
- [ ] Configure structured logging with Pino
- [ ] Set log level appropriately (INFO for production)
- [ ] Verify correlation IDs in logs

### Redis Monitoring
- [ ] Monitor Redis memory usage
- [ ] Set up alerts for Redis connection failures
- [ ] Track lock acquisition failures

### Key Metrics to Monitor
1. **Inventory Locks**
   - Lock acquisition success rate
   - Lock acquisition latency
   - Lock timeout occurrences

2. **Order Processing**
   - Order state transition errors
   - Stock restoration events
   - Concurrent checkout conflicts

3. **Authentication**
   - Token blacklist operations
   - Password change requests
   - Invalid state transition attempts

---

## 9. Performance Optimization

### Redis Optimization
```env
# Recommended Redis settings for production
REDIS_MAX_RETRIES=3
REDIS_RETRY_DELAY=1000
REDIS_CONNECTION_POOL_SIZE=10
```

### Database Connection Pooling
```typescript
// typeorm.config.ts
{
  type: 'postgres',
  poolSize: 20,  // Adjust based on load
  maxQueryExecutionTime: 1000,  // Log slow queries
}
```

### Lock Timeout Tuning
If experiencing high concurrency, adjust lock timeout in `RedisLockHelper.acquireLock()`:
```typescript
// Current: 10 seconds
// High traffic: Consider 5 seconds
// Low traffic: Can increase to 15-30 seconds
```

---

## 10. Rollback Plan

### Database Rollback
```bash
# Revert last migration
npm run typeorm migration:revert

# Restore from backup
psql -U postgres -d ecommerce < backup.sql
```

### Application Rollback
```bash
# Revert to previous Docker image
docker pull your-registry/ecommerce-backend:previous-tag
docker-compose up -d

# Or rollback Git commit
git revert HEAD
git push
```

### Feature Flags (Future Enhancement)
Consider implementing feature flags for:
- Distributed locking (fallback to single-instance mode)
- Stock restoration on cancellation
- Token blacklist (fallback to stateless auth)

---

## 11. Deployment Steps

### Step 1: Pre-Deployment
- [ ] All checklist items above completed
- [ ] Team notified of deployment window
- [ ] Rollback plan reviewed
- [ ] Database backup completed

### Step 2: Deploy
```bash
# Build production image
docker build -t ecommerce-backend:latest .

# Run database migrations
npm run typeorm migration:run

# Start application
docker-compose up -d

# Verify health check
curl http://localhost:8080/health
```

### Step 3: Smoke Tests
Run critical smoke tests immediately after deployment:
1. Health check endpoint → 200 OK
2. Login → 200 OK
3. Create order → 201 Created
4. Checkout → 201 Created
5. Cancel order → 200 OK
6. Change password → 200 OK

### Step 4: Monitoring
- [ ] Check application logs for errors
- [ ] Verify Redis connection established
- [ ] Monitor CPU/memory usage
- [ ] Watch for database connection pool exhaustion

---

## 12. Post-Deployment Verification

### Verify Critical Features

#### Distributed Locking
```bash
# Check Redis for active locks
redis-cli KEYS "inventory:lock:*"
```

**Expected**: Should show locks during active checkout, empty when idle.

#### Token Blacklist
```bash
# Check Redis for blacklisted tokens
redis-cli KEYS "blacklist:token:*"
```

**Expected**: Should show tokens after logout, auto-expire after TTL.

#### Database Consistency
```sql
-- Verify stock quantities are non-negative
SELECT id, sku, stock_quantity 
FROM product_variant 
WHERE stock_quantity < 0;

-- Should return 0 rows
```

### Performance Baseline
- [ ] Record response times for key endpoints
- [ ] Monitor Redis latency
- [ ] Track database query performance

---

## 13. Known Issues & Limitations

### Current Limitations
1. **Distributed Locking**: 
   - Single Redis instance (no cluster/sentinel)
   - Lock timeout fixed at 10 seconds
   - No automatic lock renewal

2. **Token Blacklist**:
   - Requires Redis for all authentication checks
   - No fallback for Redis failures
   - Token blacklist not shared across services

3. **Stock Restoration**:
   - Synchronous operation (blocks request)
   - No compensation for failed restorations
   - Manual intervention needed for data inconsistencies

### Future Enhancements
- [ ] Redis Cluster for high availability
- [ ] Distributed tracing (OpenTelemetry)
- [ ] Rate limiting per user
- [ ] Automated E2E tests in CI/CD
- [ ] Feature flags for gradual rollout
- [ ] Chaos engineering tests

---

## 14. Contact & Escalation

### Support Contacts
- **On-Call Engineer**: [Contact info]
- **Database Admin**: [Contact info]
- **DevOps Team**: [Contact info]

### Escalation Path
1. Check application logs and monitoring dashboard
2. Review Redis connection status
3. Contact on-call engineer
4. If critical: Execute rollback plan
5. Post-incident: Schedule retrospective

---

## 15. Documentation Updates

After successful deployment:
- [ ] Update README with new features
- [ ] Document any configuration changes
- [ ] Update API documentation (Swagger)
- [ ] Record deployment notes in wiki
- [ ] Update incident runbooks

---

## Checklist Summary

**Before Deployment**:
- [ ] Dependencies installed (bcrypt, ioredis)
- [ ] Environment variables configured and validated
- [ ] Database migrations completed
- [ ] Redis connection verified
- [ ] Service registration verified (build succeeds)
- [ ] Security hardening reviewed
- [ ] Tests passing (unit + E2E placeholders)
- [ ] Manual testing completed for critical flows
- [ ] Monitoring and alerting configured
- [ ] Rollback plan ready

**During Deployment**:
- [ ] Database backup completed
- [ ] Migrations run successfully
- [ ] Application deployed
- [ ] Health check passes

**After Deployment**:
- [ ] Smoke tests pass
- [ ] Logs reviewed (no errors)
- [ ] Redis connections active
- [ ] Critical features verified (locking, blacklist, stock)
- [ ] Performance metrics baseline recorded
- [ ] Team notified of successful deployment

---

## Appendix: Architecture Decision Records

For detailed technical decisions, refer to:
- `docs/architecture-decisions/ADR-001-custom-auth-vs-better-auth.md`
- `docs/architecture-decisions/ADR-002-redis-distributed-locking.md`
- `docs/architecture-decisions/ADR-003-stock-restoration-strategy.md`

For implementation details, refer to:
- `docs/IMPLEMENTATION_SUMMARY.md`
