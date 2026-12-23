# Rollback Procedure

**Requirements traceability:** 8.3

This document describes how to detect and recover from a failed production deployment of `ecommerce-backend`. It is grounded in the actual deployment mechanics in [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml):

- The `deploy` job runs on a **self-hosted runner** with Docker.
- Each run builds an image tagged `ecommerce-backend:<timestamp>` (e.g. `ecommerce-backend:20250115-143200`) and starts a container named `ecommerce-backend-<timestamp>` on the `ecommerce-network` Docker network, publishing port `8080`.
- Redis runs in a **separate, persistent** container (`ecommerce-redis`) that is not touched by the backend rollout — it is only created if missing and otherwise left running, so rolling the backend back or forward does not affect cached/session data in Redis.
- Image cleanup only removes images older than 24h (`docker image prune -af --filter "until=24h"`), so the image from the previous deploy is almost always still present locally when a rollback is needed.

Perform all commands below **on the self-hosted runner host**, not from a local machine, since that is where Docker and the containers actually run.

## 1. Detect a failed or bad deployment

A deployment should be considered failed/bad if any of the following are true:

1. **Health check fails.** Call the health endpoint added in task 5.1/5.2:

   ```bash
   curl -i http://localhost:8080/api/v1/health
   ```

   - HTTP `200` with `"status": "ok"` → healthy.
   - HTTP `503` with `"status": "degraded"` → at least one dependency (PostgreSQL, Redis, or Supabase Storage) is unreachable. Inspect the `dependencies` object in the response body to see which one.
   - Connection refused / timeout → the process did not start or crashed.

2. **Container is not running or not healthy.**

   ```bash
   docker ps --filter "name=ecommerce-backend"
   ```

   - No row for the new `ecommerce-backend-<timestamp>` container → it crashed on startup (or exited immediately, e.g. the `ProductionConfigGuard` from task 1 halted boot because a required secret was missing).
   - `docker ps -a --filter "name=ecommerce-backend"` shows the container with status `Exited (1)` or similar → crash loop, check logs next.

3. **Container logs show startup errors.**

   ```bash
   docker logs ecommerce-backend-<timestamp> --tail 200
   ```

   Look for unhandled exceptions, `TypeORM` connection errors, missing-env-var errors from the production config guard, or migration errors.

4. **Smoke check fails.** Confirm the app actually serves requests, not just that the container is "Up":

   ```bash
   curl -f http://localhost:8080/docs
   ```

   (This mirrors the "Verify deployment" step already in `deploy.yml`.)

If any of 1–4 indicate a problem, proceed to the rollback steps below.

## 2. Roll back the application container

Because the pipeline tags every build with a timestamp and only prunes images older than 24 hours, the previous working image is almost certainly still on disk.

**Step 1 — List available images and pick the last known-good tag:**

```bash
docker images ecommerce-backend --format "table {{.Repository}}:{{.Tag}}\t{{.CreatedAt}}"
```

Identify the tag immediately before the bad deployment (the image tags are timestamps, so they sort chronologically). Example output:

```
REPOSITORY:TAG                         CREATED AT
ecommerce-backend:20250115-143200      2025-01-15 14:32:05 +0000 UTC   <- bad deploy
ecommerce-backend:20250114-091500      2025-01-14 09:15:03 +0000 UTC   <- last known-good
```

**Step 2 — Stop and remove the bad container (keep the image for post-mortem if useful):**

```bash
docker stop ecommerce-backend-20250115-143200
docker rm ecommerce-backend-20250115-143200
```

**Step 3 — Start a new container from the previous image, on the same network and port.**

Reuse the `.env` file that the pipeline wrote on the runner (it is left in the job's working directory on the self-hosted runner after the run; if it has been cleaned up, regenerate it from the same secrets used for the last-good deploy before continuing):

```bash
docker run -d \
  --name ecommerce-backend-rollback-$(date +%Y%m%d-%H%M%S) \
  --restart unless-stopped \
  --network ecommerce-network \
  -p 8080:8080 \
  --add-host=host.docker.internal:host-gateway \
  --env-file .env \
  ecommerce-backend:20250114-091500
```

Do **not** touch the `ecommerce-redis` container — it is independent of the backend rollout and should keep running throughout.

**Step 4 — Confirm the rollback container is up:**

```bash
docker ps --filter "name=ecommerce-backend"
```

## 3. Database rollback considerations

The project uses TypeORM migrations (`src/database/data-source.ts`, task 3.1), with the following scripts already defined in `package.json`:

```bash
npm run migration:run      # apply pending migrations
npm run migration:revert   # revert the most recently applied migration
```

If the failed deployment included a schema migration (e.g. a new column or table that the rolled-back code no longer expects), run, on the runner, from the project directory with the production database connection configured:

```bash
npm run migration:revert
```

**Risk — read before reverting:**

- `migration:revert` only undoes the single most recently applied migration. If more than one migration was applied as part of the bad deploy, run it once per migration, most recent first, confirming the schema after each run.
- If production traffic already wrote data that depends on a new column or table introduced by that migration (e.g. rows populated through the new column during the brief window the bad deploy was live), reverting will drop or orphan that data. Before reverting:
  1. Check whether any row written during the bad deploy's uptime actually used the new column/table (`WHERE created_at >= <bad-deploy-start> AND <new_column> IS NOT NULL`, adjusted to the actual migration).
  2. If such data exists and is meaningful, export/back up the affected rows before reverting.
  3. If the previous application version simply ignores the new column (additive, backward-compatible change), it is often safer to **leave the migration applied** and only roll back the application container — skip `migration:revert` entirely. Only revert the migration when the schema change is itself the cause of the incident (e.g. a bad constraint, a destructive column drop/rename) or when the rolled-back code would error against the new schema.

## 4. Post-rollback verification

After the rollback container is running (and any necessary migration revert is complete):

1. **Health check:**

   ```bash
   curl -i http://localhost:8080/api/v1/health
   ```

   Expect HTTP `200` and `"status": "ok"` with all three dependencies (PostgreSQL, Redis, Supabase Storage) healthy.

2. **Basic smoke check** against a known endpoint:

   ```bash
   curl -f http://localhost:8080/docs
   ```

   Optionally also hit a real read endpoint used by the frontend (e.g. a product listing endpoint) to confirm the API responds with valid data end to end.

3. **Logs clean of new errors:**

   ```bash
   docker logs ecommerce-backend-rollback-<timestamp> --tail 200 -f
   ```

   Watch for a short period (a few minutes of real traffic, or manually exercise a few flows) to confirm no new exceptions appear.

4. Once confirmed stable, remove the bad image if it is confirmed unusable (optional — the 24h prune will remove it automatically if left alone):

   ```bash
   docker rmi ecommerce-backend:20250115-143200
   ```

## 5. Preventing this next time

The primary defense against shipping a bad deployment is **Requirement 5 (automated testing gating the pipeline)**, implemented in task group 8: a `test` job (`npm ci && npm run build && npm test && npm run test:e2e`) that the `deploy` job depends on (`needs: [test]`), so a failing test blocks the deploy job from ever running. Keeping that test job green and comprehensive — covering registration/login, checkout/payment, order cancellation with stock restoration, and account lock/unlock as required — is what should prevent most rollback scenarios described in this document from occurring in the first place. This rollback procedure exists as the safety net for the cases that slip past CI (infrastructure issues, environment/secret misconfiguration, migrations with unanticipated production-data implications), not as a substitute for it.
