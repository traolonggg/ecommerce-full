# ADR-002: Redis Distributed Locking for Inventory

**Status:** Accepted

**Date:** 2024-12-22

**Context:**

The e-commerce platform needs to prevent overselling during concurrent checkouts (UC06.1). Without proper synchronization, multiple users can purchase the same product simultaneously, resulting in negative stock quantities.

**Problem:**

The original `reduceInventory` method in `payment.service.ts` performed:
1. Read product stock
2. Calculate new stock
3. Update product stock

This creates a race condition:
```
Time | User A                    | User B
-----|---------------------------|---------------------------
 1   | Read stock = 1            |
 2   |                           | Read stock = 1
 3   | Update stock = 0          |
 4   |                           | Update stock = 0 (should fail!)
```

**Decision:**

Implement Redis-based distributed locking using the SET NX PX pattern with 10-second TTL.

**Implementation:**

1. **RedisLockHelper** (`src/shared/helpers/redis-lock.helper.ts`):
   - `acquireLock(key, ttl)`: Atomically acquire lock with expiry
   - `releaseLock(key, token)`: Safely release lock with token validation
   - Uses Lua script for atomic check-and-delete

2. **RedisService** (`src/shared/services/redis.service.ts`):
   - Singleton Redis client for the application
   - Configured via REDIS_URL or REDIS_HOST/REDIS_PORT
   - Automatic reconnection with exponential backoff

3. **Updated reduceInventory** in `PaymentService`:
   ```typescript
   for (const item of orderItems) {
       const lockKey = `inventory:lock:${item.variantId || item.productId}`;
       const lockToken = await this.lockHelper.acquireLock(lockKey, 10000);
       
       if (!lockToken) {
           throw new ConflictException('Product locked by another transaction');
       }
       
       try {
           // Atomic update with stock validation
           const result = await this.dataSource
               .createQueryBuilder()
               .update(Product)
               .set({ stockQuantity: () => 'stock_quantity - :qty' })
               .where('id = :id AND stock_quantity >= :qty', { ... })
               .execute();
           
           if (result.affected === 0) {
               apiBadRequest('Insufficient stock');
           }
       } finally {
           await this.lockHelper.releaseLock(lockKey, lockToken);
       }
   }
   ```

**Rationale:**

1. **Redis SET NX PX Pattern:**
   - Atomic operation (no race condition)
   - Automatic expiry prevents deadlocks
   - Token-based release prevents accidental unlocking

2. **10-Second TTL:**
   - Exceeds max transaction time (~2-3 seconds)
   - Short enough to minimize lock contention
   - Automatically releases on crashes

3. **Per-Product/Variant Locking:**
   - Granular locks minimize contention
   - Different products can be purchased concurrently
   - Lock key: `inventory:lock:variant:{id}` or `inventory:lock:product:{id}`

4. **Atomic Stock Update:**
   - SQL `WHERE stock_quantity >= :qty` ensures no negative stock
   - Database-level validation as final safeguard

**Alternatives Considered:**

1. **Database Row Locking (SELECT FOR UPDATE):**
   - Pros: No Redis dependency
   - Cons: Slower, can cause deadlocks, ties up DB connections
   - Rejected: PostgreSQL row locks are heavyweight for high-concurrency scenarios

2. **Optimistic Locking (Version Column):**
   - Pros: No distributed lock needed
   - Cons: Retry complexity, poor UX (users see failures)
   - Rejected: Requires implementing retry logic and version tracking

3. **Redlock Algorithm:**
   - Pros: More fault-tolerant (multi-Redis)
   - Cons: Complex, requires 3+ Redis instances
   - Rejected: Overkill for single-instance deployment

**Consequences:**

**Positive:**
- ✅ Prevents overselling (UC06.1 requirement)
- ✅ Atomic stock validation
- ✅ Automatic lock expiry (no deadlocks)
- ✅ Scales horizontally (multiple app instances can coordinate)

**Negative:**
- ⚠️ Redis becomes critical dependency (if down, checkouts fail)
- ⚠️ Slight performance overhead (~2-5ms per lock operation)
- ⚠️ Need to monitor for lock leaks (stuck locks)

**Failure Modes:**

1. **Redis Down:**
   - Current: Checkout fails with ConflictException
   - Future: Consider fallback to database locking

2. **Lock Timeout:**
   - If transaction takes >10s, lock expires
   - Next transaction acquires lock → potential conflict
   - Mitigation: Monitor transaction duration, increase TTL if needed

3. **Lock Leak:**
   - If app crashes after acquire but before release
   - Lock expires automatically after 10s
   - Minimal impact due to short TTL

**Monitoring:**

Track these metrics:
- Lock acquisition failures (indicates high contention)
- Lock acquisition latency
- Transactions that exceed lock TTL
- Overselling incidents (should be zero)

**Testing:**

1. **Concurrency Test:**
   - 10 concurrent checkouts for product with stock=5
   - Verify: 5 succeed, 5 fail, final stock=0

2. **Lock Timeout Test:**
   - Simulate slow transaction (>10s)
   - Verify: Lock expires, next transaction succeeds

3. **Redis Failure Test:**
   - Stop Redis
   - Verify: Checkout fails gracefully with error message

**Related:**
- UC06.1 (Checkout with stock validation)
- ADR-003 (Stock Restoration Strategy)

**References:**
- [Redis SET NX PX](https://redis.io/commands/set/)
- [Redlock Algorithm](https://redis.io/docs/manual/patterns/distributed-locks/)
