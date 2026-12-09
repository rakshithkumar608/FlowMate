# Phase 15 — Billing, Usage Metering, Quotas, Load Testing & Production Release

## 1. Phase Objectives & Prerequisites
- **Objective:** Implement the usage metering ledger, atomic execution quota reservations, server-side plan limit enforcement (`maxWorkflows`, `maxMembers`, `maxConcurrentRuns`, `maxMonthlyRuns`), provider-abstracted hosted Billing & Sandbox Checkout/Webhooks (Stripe & Razorpay sandbox adapters; **final provider and pricing subject to owner sign-off**), `/w/:slug/billing` UI, OpenTelemetry observability, k6 load testing (`L01`: 100 concurrent runs), MongoDB backup/restore drill, staging deploy smoke tests, and the complete **Blueprint Section 15 End-to-End Live Demonstration**.
- **Prerequisites:** Phases 01–14 completed and verified.
- **Commercial / External Decisions Required Before Production Activation:**
  - Owner selection of billing provider (**Stripe** vs. **Razorpay**) and final currency/pricing amounts in `plans` collection.
  - Production hosting targets (Web host, persistent Node API/Worker host, managed MongoDB Atlas RS, managed Redis, S3-compatible object storage, KMS key, domain & TLS, RPO/RTO sign-off).

## 2. Dependencies on Previous and Upcoming Phases
- **Depends on:** Phase 10 (Analytics/Usage), Phase 11 (Retry & linked recovery run billing policy), Phase 14 (Owner capability & security hardening).
- **Feeds into:** Production Release & Launch Readiness.

## 3. Technologies & Packages Required
- **Billing & Metering:** `stripe` (Stripe Test/Sandbox SDK) and/or `razorpay` (Razorpay Test/Sandbox SDK) behind a clean `BillingProvider` interface.
- **Observability:** `@opentelemetry/sdk-node`, `@opentelemetry/auto-instrumentations-node`, `@opentelemetry/exporter-trace-otlp-http`, `prom-client` (queue lag, stuck runs, retries, provider failures, socket reconnects, API latency).
- **Load & Audit Tools:** `k6` (load & concurrency benchmarking), `@axe-core/playwright`, `pnpm audit` / `trivy` / secret-scan CI check.

## 4. Exact Files & Folders to Create or Modify
- **Create/Modify `packages/contracts/src/`:**
  - `billing.ts` (`BillingSummaryDto`, `UsageTrendDto`, `InvoiceDto`, `CheckoutSessionRequest`, `CheckoutSessionResponse`)
- **Create `apps/api/src/`:**
  - `services/billing/billingProvider.interface.ts`, `stripe.provider.ts`, `razorpay.provider.ts` (hosted checkout/portal + raw-body webhook signature verification)
  - `repositories/subscription.repo.ts`, `repositories/usageLedger.repo.ts`, `repositories/usageCounter.repo.ts`, `repositories/billingEvent.repo.ts`, `repositories/invoice.repo.ts`
  - `services/quota.service.ts` (atomic `reserveExecutionUnit`, `commitExecutionUnit`, `releaseExecutionUnit`, `checkWorkflowQuota`, `checkMemberQuota`, `checkConcurrencyQuota`)
  - `services/billing.service.ts` (`createCheckout`, `createPortal`, `handleWebhookEvent` with `providerEventId` dedupe + out-of-order state reconciliation + failed-renewal grace period + non-destructive downgrade)
  - `controllers/billing.controller.ts`, `routes/billing.routes.ts` (separate raw-body Express middleware on `/api/v1/billing/webhooks/:provider`)
  - `lib/otel.ts`, `lib/metrics.ts` (`/metrics` internal/protected endpoint)
  - `scripts/migrations/0014_billing_usage_collections.ts`
- **Modify `apps/api/src/services/execution.service.ts` & `apps/worker/`:**
  - Reserve 1 execution unit atomically when accepting a production run (`POST /run`, webhook, schedule); commit once on start; release if run never starts; separate test/simulation quotas; retries within same run NOT billed twice; linked recovery runs follow published policy (1 new run).
- **Create `apps/web/src/`:**
  - `features/billing/` (`billing-overview.tsx`, `usage-charts.tsx`, `invoices-table.tsx`, `payment-method-card.tsx`)
  - `app/(app)/w/[slug]/billing/page.tsx`
- **Create `tests/load/` & `infra/` & `scripts/`:**
  - `tests/load/concurrent-runs.k6.js` (`L01` 100 concurrent runs + metadata p95 latency benchmark)
  - `tests/e2e/full-live-demo.spec.ts` (automates Blueprint Section 15 end-to-end live demonstration)
  - `scripts/backup-restore-drill.ps1` (`mongodump` / `mongorestore` verification script)
  - `infra/` (deployment manifests / Dockerfile for `api` & `worker` persistent Node services, graceful `SIGTERM` drain, staging smoke script)
- **Modify `docs/openapi.yaml`** & `docs/postman/FlowMate.postman_collection.json`.

## 5. Frontend Screens & Component Requirements
- **`/w/:slug/billing` (`refimages/Billing and usage.png` + canonical rules):**
  - **Design Override:** Do **NOT** hardcode `"₹1,199 / month"` or `"100+ integrations"` or mock `"Visa •••• 4242"`! Display real DB `subscriptions`, DB `plans` price formatted from integer minor units (`amountMinor`, `currency`), real `usageCounters` (`Executions`, `Active Workflows`, `Team Members`), real `invoices` (from provider webhook sync with hosted invoice PDF link), and real payment method summary (brand/last4 from provider or `"No payment method on file"`).
  - Tabs: `Overview`, `Usage` (trend chart from `usageLedger` / `usageCounters`), `Invoices`, `Payment Method` (hosted portal redirect button — **zero raw card input fields**).
  - Clear `"Sandbox Mode"` banner while connected to test payment provider.

## 6. Backend Services & Business Logic
- **Atomic Quota Reservation (`B02`):**
  - Uses conditional MongoDB `findOneAndUpdate`:
    ```ts
    usageCountersCol.findOneAndUpdate(
      { workspaceId, periodKey, meter: "executions", $expr: { $lt: [{ $add: ["$used", "$reserved"] }, planLimit] } },
      { $inc: { reserved: 1 } },
      { session, returnDocument: "after" }
    )
    ```
  - Prevents race conditions under 100 concurrent requests (`429 QUOTA_EXCEEDED` once limit reached).
  - On worker start: atomically moves `reserved: -1, used: +1` and inserts idempotent `usageLedger` event (`eventKey = run:${runId}:start`). If run cancelled/aborted before starting: `reserved: -1`.
- **Webhook-Driven Entitlements (`B01`, `B03`):**
  - `POST /billing/checkout` returns hosted provider URL. Returning to `?checkout=success` refreshes UI status **without** changing `subscriptions.planId` or quotas (`B03`).
  - Only `POST /billing/webhooks/:provider` (verified cryptographic signature over raw body) updates `subscriptions`!
  - Deduplicates via `billingEvents` unique index on `providerEventId`. Handles out-of-order events by comparing provider event `created` timestamp / fetching authoritative subscription status if stale.
  - Failed renewal enters `past_due` grace period; eventual downgrade to `free` enforces limits on **new** activations/runs without deleting user workflows or run history!

## 7. Database Schemas, Indexes & Migrations
- **`subscriptions`:** `_id`, `workspaceId`, `planCode`, `provider` (`"stripe" | "razorpay" | "none"`), `providerCustomerId`, `providerSubscriptionId`, `status` (`"active" | "trialing" | "past_due" | "cancelled"`), `currentPeriodStart`, `currentPeriodEnd`, `lastProviderEventAt`, `paymentMethodSummary` (`{ brand, last4, expMonth, expYear } | null`), `updatedAt`.
  - Indexes: `{ workspaceId: 1 }` (`unique: true`), `{ providerSubscriptionId: 1 }` (`sparse: true`).
- **`usageLedger`:** `_id`, `workspaceId`, `meter` (`"executions" | "test_runs" | "simulations"`), `eventKey` (`string`), `delta` (`int`), `periodKey` (`string`, e.g. `"2026-12"`), `runId`, `createdAt`.
  - Indexes: `{ workspaceId: 1, meter: 1, eventKey: 1 }` (`unique: true`), `{ workspaceId: 1, periodKey: 1, createdAt: -1 }`.
- **`usageCounters`:** `_id`, `workspaceId`, `periodKey`, `meter`, `used` (`int`), `reserved` (`int`), `updatedAt`.
  - Indexes: `{ workspaceId: 1, periodKey: 1, meter: 1 }` (`unique: true`).
- **`billingEvents`:** `_id`, `provider`, `providerEventId` (`string`), `type`, `processedAt`.
  - Indexes: `{ providerEventId: 1 }` (`unique: true`).
- **`invoices`:** `_id`, `workspaceId`, `providerInvoiceId` (`string`), `amountMinor` (`int`), `currency`, `status` (`"paid" | "open" | "void"`), `hostedUrl`, `issuedAt`.
  - Indexes: `{ providerInvoiceId: 1 }` (`unique: true`), `{ workspaceId: 1, issuedAt: -1 }`.

## 8. API Endpoints with Request & Response Schemas
- `GET /api/v1/workspaces/:wid/billing` -> `200 { data: BillingSummaryDto }`.
- `GET /api/v1/workspaces/:wid/billing/usage?from&to` -> `200 { data: UsageTrendDto }`.
- `GET /api/v1/workspaces/:wid/billing/invoices` -> `200 { data: InvoiceDto[] }`.
- `POST /api/v1/workspaces/:wid/billing/checkout` -> `{ planCode, interval: "monthly" | "yearly" }` -> `200 { data: { checkoutUrl } }` (owner only).
- `POST /api/v1/workspaces/:wid/billing/portal` -> `200 { data: { portalUrl } }` (owner only).
- `POST /api/v1/billing/webhooks/:provider` (raw body, signature verified) -> `200 { received: true }`.

## 9. Authentication & Authorization Requirements
- `owner` only for `/billing/checkout` and `/billing/portal` (`admin`/`editor`/`viewer` receive `403`).
- `viewer`/`editor`/`admin` can view `/billing` usage only if allowed by policy (or restrict billing financials to `admin`/`owner`, usage meter to members).
- Webhook endpoint bypasses user session/CSRF and validates strict cryptographic provider signature.

## 10. Real-Time Event Requirements
- Worker/API emits `usage.updated` Socket.IO event to `workspace:{id}` whenever execution units change so the sidebar usage meter and `/billing` page update live.

## 11. Error Handling, Security & Rollback Requirements
- **PCI Compliance:** Zero raw card numbers or CVVs ever touch FlowMate backend or frontend.
- **Graceful Worker Drain:** On `SIGTERM`, `apps/worker` stops pulling new BullMQ jobs, waits up to `30s` for active nodes to commit, closes Mongo/Redis cleanly.
- **Rollback Strategy:** Disable billing upgrade checkout (keep free quota fallback), roll back deployment image via CI/CD, restore MongoDB from pre-deploy snapshot if schema incompatible.

## 12. Unit, Integration, API & End-to-End Testing
- **Unit (`vitest`):** Integer minor-unit currency calculations, quota reservation/release math, webhook signature verification, out-of-order event timestamp guard.
- **Integration (`supertest` + Mongo RS + Redis):**
  - **B01:** Duplicate billing webhook `providerEventId` -> exactly 1 DB update; invalid signature -> `401/400`.
  - **B02:** 20 parallel `POST /run` requests against workspace with `remainingQuota = 5` -> **exactly 5** succeed (`202`), **15** return `429 QUOTA_EXCEEDED`, `used + reserved` never exceeds `5`.
  - **B03:** Checkout redirect without webhook leaves subscription unchanged (`free`).
- **Load & Benchmark (`k6` — `L01`):**
  - Run `tests/load/concurrent-runs.k6.js` submitting 100 concurrent runs under configured limits -> verify 0 lost runs, measure actual API `p95` (target `<500ms`), queue lag, worker memory, and Socket.IO delivery latency (target `<2s`); record measured numbers honestly.
- **End-to-End Live Demonstration (`tests/e2e/full-live-demo.spec.ts` — Blueprint Section 15):**
  1. Create test workspace, connect test MongoDB + Slack/Gmail accounts.
  2. Build Client Enquiry workflow (`Webhook -> Validate -> MongoDB -> Gmail -> Slack`), validate, publish `v1`, activate signed webhook.
  3. Submit sample JSON via Postman/HTTP -> observe `queued -> running -> succeeded` live & verify real MongoDB/Slack/Gmail effects -> reload browser to confirm persisted timeline.
  4. Revoke/misconfigure Slack/Gmail test credential -> submit 2nd event -> observe failure + redacted error.
  5. Restore connection -> resume from failed node -> verify checkpoint preserved & no repeated MongoDB insert.
  6. Add `Approval` node before Slack -> submit -> approve from second authorized account -> observe run resume & succeed.
  7. Import template, test custom HTTP node, inspect Analytics & Usage, verify unauthorized user denied, verify billing sandbox webhook dedupe.
- **Backup & Restore Drill:** Run `scripts/backup-restore-drill.ps1` against disposable test DB and verify 100% document count & checksum parity.

## 13. Postman Testing Instructions
1. Run full collection `docs/postman/FlowMate.postman_collection.json` via Newman across all folders `01` through `15`.
2. In folder `15 - Billing & Release`: compute valid sandbox webhook HMAC signature -> send `POST /billing/webhooks/:provider` twice with same `eventId` -> verify plan updates once; send invalid signature -> verify `401/400`; test `429` quota cap.

## 14. Terminal Commands & Expected Results
```powershell
pnpm db:migrate
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm test:e2e
pnpm exec newman run docs/postman/FlowMate.postman_collection.json -e docs/postman/local.postman_environment.json
k6 run tests/load/concurrent-runs.k6.js
.\scripts\backup-restore-drill.ps1
pnpm build
```
- **Expected Results:** B01–B03, L01 (100 concurrent runs, 0 lost), full Section 15 E2E demo, full Newman suite, accessibility audit, and backup/restore drill all pass with recorded benchmark outputs before production approval.

## 15. Acceptance Criteria & Completion Checklist
- [ ] Atomic execution quota reservation (`B02`) and webhook-driven entitlement sync (`B01`, `B03`) pass all concurrency and negative tests.
- [ ] `/w/:slug/billing` renders real usage, invoices, and hosted checkout/portal links with zero hardcoded mock prices.
- [ ] `k6` load test (`L01`) completes 100 concurrent runs with zero lost runs and documented latency metrics.
- [ ] OpenTelemetry traces, structured Pino logs, metrics, and backup/restore drill verified.
- [ ] Complete Blueprint Section 15 live demonstration passes end-to-end with zero critical defects.
- [ ] Owner sign-off obtained on billing provider, pricing, hosting, retention, and production credentials before production go-live.
