# Production Operations Checklist

**Requirements traceability:** 2.1, 2.2, 3.1 (see `.kiro/specs/production-readiness/requirements.md`)

This is an operational decision checklist, not a code change. It records the
**current real state** of the two external dependencies that `ProductionConfigGuard`
(task 1) and the health endpoint (task 5) assume are production-grade — the
email provider and the image storage provider — and lists what still needs to
be decided and configured by a human before this backend goes live. Nothing
here is automated; each box must be ticked by whoever owns the production
environment.

## 1. Email provider (Requirements 2.1, 2.2)

### Current state

- `.env.dev` currently has:
  ```
  SMTP_USER=duckhuy207@gmail.com
  SMTP_PASS=xupmjcmcmnquntez
  SMTP_FROM=duckhuy207@gmail.com
  ```
  This is a **personal Gmail account**, not a transactional email provider.
- `ProductionConfigGuard.assertEmailProviderIsNotPersonal` (`src/config/production-config.guard.ts`,
  task 2.3) checks `SMTP_USER` against `PERSONAL_EMAIL_DOMAINS` (`gmail.com`,
  `yahoo.com`, `outlook.com`, ...) whenever `NODE_ENV=production`. With the
  current `.env.dev` values, starting the app with `NODE_ENV=production` **will
  correctly fail to boot** — this is the guard doing its job, not a bug. The
  dev SMTP credentials above must never be copied into a production `.env`.
- Gmail SMTP also has an account-level sending quota (roughly 500 messages/day
  for a regular Gmail account) and is not designed for a different
  application's domain reputation — it is not a decision to defer, it is
  already disqualified by both the guard and by Gmail's own terms of use for
  bulk/application mail.

### Checklist

- [ ] Choose a real transactional email provider. Options to evaluate (listed
      neutrally, pick based on pricing/ops fit, not listed in order of
      preference):
  - [ ] **Resend** — SMTP + HTTP API, domain verification via DNS.
  - [ ] **SendGrid** (Twilio) — SMTP + HTTP API, long-standing deliverability
        track record.
  - [ ] **Amazon SES** — cheapest at volume if already on AWS, but starts in
        a "sandbox" mode that only sends to verified addresses until
        production access is requested and approved.
  - [ ] **Postmark** — SMTP + HTTP API, historically strong focus on
        transactional (non-marketing) email deliverability.
- [ ] For the chosen provider, confirm its **send limit** (daily or monthly
      quota, and any per-second/per-minute rate limit) is comfortably above
      expected volume. Estimate expected volume from this system's actual
      email-sending call sites (`src/app/email/email-safe.wrapper.ts`
      call sites — email verification, password reset, order confirmation,
      payment invoice): `(signups + password resets + orders) per day`. Pick a
      plan/tier with headroom for traffic spikes (e.g. promotions), not just
      the current average.
- [ ] Verify the sending domain (SPF/DKIM/DMARC DNS records) with the chosen
      provider so mail is not flagged as spam by recipient mail servers.
- [ ] Confirm the account is a **business/paid or verified** account, not a
      free personal mailbox — re-check this explicitly even after switching
      providers, since most providers also offer free personal-tier signups
      that are not meant for production traffic.
- [ ] Update the production environment's secrets (not `.env.dev`, not any
      file committed to version control) with the new provider's credentials:
      `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (and `SMTP_HOST`/`SMTP_PORT` if the
      provider uses different SMTP endpoints than the current config assumes).
- [ ] Start the app with `NODE_ENV=production` against the new credentials and
      confirm `ProductionConfigGuard` passes (no missing-secret error, no
      personal-email-domain rejection) and the process actually binds the
      port.
- [ ] Send one real test email through each business flow (signup
      verification, password reset, order confirmation, payment invoice) in a
      staging or production environment and confirm it arrives (check spam
      folder too).

## 2. Storage anti-data-loss (Requirement 3.1)

### Current state

- Product images are stored in **Supabase Storage** (`SUPABASE_URL`,
  `SUPABASE_BUCKET_NAME=product-images` in `.env.dev`), accessed through
  `SupabaseService` (`src/app/supabase/supabase.service.ts`).
- This Supabase project has **previously been paused and lost its bucket
  contents once already**. There is currently no documented backup or
  retention policy configured for Storage in the Supabase dashboard.
- Image metadata (path, alt text, `isPrimary`, `idempotency_key`) is stored
  separately in PostgreSQL (`product_images` table), independent of the
  actual files in Storage, per Requirement 3.2 — but that only lets the
  system detect that a file is missing; it does not recover the file itself.

### Checklist

- [ ] Confirm the Supabase project's plan does **not** auto-pause on
      inactivity (free-tier Supabase projects pause after 7 days of
      inactivity by default). If staying on a plan that can still auto-pause,
      set up a monitoring alert (e.g. a scheduled ping/health check, or
      Supabase's own project-activity notifications) that fires *before* the
      pause threshold is reached, so someone can intervene.
- [ ] Set up a **documented backup/export routine for bucket contents**.
      Note explicitly: Supabase does **not** automatically back up Storage
      bucket files the way it backs up the Postgres database (Postgres gets
      automatic daily backups/PITR depending on plan; Storage objects do not
      get the equivalent). A backup routine has to be built separately, e.g.:
  - [ ] A scheduled job (cron, GitHub Actions, or similar) that syncs/copies
        the bucket contents to a second location (another Supabase bucket in
        a different project, S3, or any off-platform object storage).
  - [ ] Or, at minimum, a documented manual export procedure and schedule
        (who runs it, how often, where the export is kept) until an automated
        job exists.
  - [ ] Decide and document a retention window (how many days/versions of
        backups are kept) and where that decision lives (this file, or a
        follow-up ops doc).
- [ ] Verify `SUPABASE_SERVICE_ROLE_KEY` (not `SUPABASE_ANON_KEY`, the
      publishable key) is what the backend actually uses for write
      operations. Per the existing design in `SupabaseService` constructor
      (`src/app/supabase/supabase.service.ts`), the service-role key is
      preferred and the anon key is only a fallback for read-only setups
      where Storage RLS allows it — confirm the production environment sets
      `SUPABASE_SERVICE_ROLE_KEY` so uploads/deletes do not silently rely on
      anon-key RLS permissions (which may be more permissive or more
      restrictive than intended).
- [ ] Confirm the production health endpoint (`GET /api/v1/health`, task 5.2)
      reports Supabase Storage as a monitored dependency and that an alert is
      wired to its `degraded` status, not just manually checked.

## 3. Pre-deploy sanity checks

- [ ] Run the relational-integrity script manually before deploying:
      `npm run check:integrity` (wraps `scripts/check-relational-integrity.ts`,
      task 4.4). Review the JSON report it prints to stdout for any
      `invalidCategoryReferences` entries and resolve them before going live.

## 4. Companion documents to review before going live

- [ ] [`docs/ROLLBACK_PROCEDURE.md`](./ROLLBACK_PROCEDURE.md) (task 5.5) —
      steps to detect and recover from a failed production deployment.
- [ ] [`docs/USE_CASE_COMPLIANCE.md`](./USE_CASE_COMPLIANCE.md) (task 7.1) —
      status of all 39 use cases from `UsecaseReport.txt`; confirm zero rows
      remain in the "needs fix" state (Requirement 6.3) before deployment.
