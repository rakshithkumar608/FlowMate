# Phase 10 — Real-Time Execution Centre, Socket.IO & Analytics Dashboard

## 1. Phase Objectives & Prerequisites
- **Objective:** Build the real-time event transport layer (Socket.IO + `@socket.io/redis-adapter`, session handshake auth, workspace/run room membership enforcement, monotonic per-run `sequence` gap detection & REST replay) and the full monitoring UI: Execution History (`/w/:slug/executions`), Live Execution Detail (`/w/:slug/executions/:runId` with Timeline, Input/Output JSON viewers, redacted Logs tab), real Dashboard metrics (`/w/:slug/dashboard`), and Analytics & CSV Export (`/w/:slug/analytics`).
- **Prerequisites:** Phase 07 (worker emitting `runEvents` & `logs` into `outbox`), Phase 04 (`AppShell`).

## 2. Dependencies on Previous and Upcoming Phases
- **Depends on:** Phase 04, Phase 06, Phase 07, Phase 08.
- **Feeds into:**
  - **Phase 11:** Execution Detail surfaces Cancel, Retry/Resume controls, and Uncertain Effect confirmation dialogs.
  - **Phase 12:** Approval notifications and `approval.requested` / `approval.decided` events stream over this Socket.IO pipeline.
  - **Phase 15:** Dashboard & Usage analytics reconcile directly against `usageLedger` and `runs`.

## 3. Technologies & Packages Required
- **Backend (`apps/api`, `apps/worker`):** `socket.io`, `@socket.io/redis-adapter`, `json2csv` or safe RFC-4180 CSV serializer (with CSV formula injection protection!).
- **Frontend (`apps/web`):** `socket.io-client`, `recharts` (area charts, bar charts, donut failure breakdown matching `Dashboard.png` & `Analytics.png`).

## 4. Exact Files & Folders to Create or Modify
- **Modify `packages/contracts/src/`:**
  - `events.ts` (`SocketEventEnvelope`: `{ eventId, workspaceId, runId?, sequence, type, occurredAt, data }`)
  - `analytics.ts` (`DashboardSummaryDto`, `AnalyticsReportDto`, `FailureCategoryBreakdownDto`)
- **Create `apps/api/src/`:**
  - `realtime/socketServer.ts` (Socket.IO initialization with Redis adapter, cookie auth at handshake, `join:workspace` / `join:run` re-verifying membership, `emitToRoom`)
  - `realtime/outboxPublisher.ts` (subscribes to Redis pub/sub channel published by `apps/worker` outbox dispatcher, broadcasts typed events to authorized rooms)
  - `services/analytics.service.ts` (MongoDB aggregation pipelines + short 15s Redis cache invalidated on terminal run events, UTC-to-workspace-timezone date bucketing, CSV export with `=,+,-,@` formula prefix sanitization)
  - `controllers/analytics.controller.ts`, `routes/analytics.routes.ts`
  - `scripts/migrations/0009_analytics_indexes.ts` (compound indexes for aggregation performance)
- **Modify `apps/api/src/controllers/execution.controller.ts`:**
  - Add `GET W/runs/:id/events?after=sequence`, `GET W/runs/:id/logs?severity&nodeId&cursor`, `GET W/runs/:id/nodes/:nodeId` (returns node attempts + decrypted/redacted input/output preview).
- **Create `apps/web/src/`:**
  - `lib/socket-client.ts` (singleton Socket.IO client, reconnect + `after=lastSequence` gap detection & REST reconciliation, `"Live"` / `"Reconnecting / Poll Fallback"` indicator)
  - `features/executions/` (`executions-table.tsx`, `execution-timeline.tsx`, `node-attempt-inspector.tsx`, `execution-logs-viewer.tsx`)
  - `features/analytics/` (`dashboard-view.tsx`, `execution-activity-chart.tsx`, `analytics-view.tsx`, `failure-donut-chart.tsx`)
  - `app/(app)/w/[slug]/executions/page.tsx`, `app/(app)/w/[slug]/executions/[runId]/page.tsx`
  - `app/(app)/w/[slug]/analytics/page.tsx`
  - Update `app/(app)/w/[slug]/dashboard/page.tsx` with live aggregated data & charts.
- **Modify `docs/openapi.yaml`** & `docs/postman/FlowMate.postman_collection.json`.

## 5. Frontend Screens & Component Requirements
- **`/w/:slug/executions`:** Server-cursor-paginated table (`Run ID`, `Workflow`, `Trigger`, `Status`, `Duration`, `Started At`), filters (`Status`, `Workflow`, `Date Range`), empty state & loading skeleton.
- **`/w/:slug/executions/:runId` (`refimages/Execution.png`):**
  - Header: Workflow name + pinned version (`v1.4.2`), Run status badge, Run ID, Duration, Trigger time, `"Live"` emerald pulse dot (or `"Disconnected — Polling"` fallback banner).
  - Left panel: `Execution Timeline` showing ordered steps with real status icons, timing (`234 ms`), and redacted error cards.
  - Right panel tabs: `Execution Details`, `Input` (formatted JSON + copy/download), `Output` (formatted JSON + copy/download), `Logs` (severity filter `All / Info / Warn / Error` + search).
  - Reloading page fetches persisted REST snapshot (`GET W/runs/:id` + `/nodes` + `/logs`) so state is never lost on refresh.
- **`/w/:slug/dashboard` (`refimages/Dashboard.png`):**
  - KPIs: `Total Workflows`, `Successful Runs`, `Failed Runs`, and **optional** `Time Saved (Estimated)` (shown **only** if workspace owner configured `timeSavedMinutesPerRun > 0`, explicitly labelled `"Estimate"`).
  - `Execution Activity` area chart (`Successful Runs` emerald `#059669`, `Failed Runs` red `#DC2626`) with range selector (`7d`, `30d`, `90d`).
  - `Quick Actions` card + `Recent Workflow Runs` table with `"View All Executions"` link.
- **`/w/:slug/analytics` (`refimages/Analytics.png`):**
  - KPIs: `Total Executions`, `Success Rate` (explicit formula: `succeeded / (succeeded + failed + timed_out)` excluding `cancelled`), `Avg. & p95 Duration`, `Active Workflows`.
  - Charts: `Execution Trends`, `Average Execution Duration`, `Execution Volume`, `Top Workflows by Executions`, `Failure Breakdown` donut (categories: `API_ERROR`, `VALIDATION_FAILED`, `TIMEOUT`, `AUTH_ERROR`, `OTHER`), `Execution Insights` (computed strictly from period-over-period DB deltas).
  - Date range + workspace timezone indicator + `"Export CSV"` button.

## 6. Backend Services & Business Logic
- **Socket.IO Authorization & Gap Replay (`R07`):**
  - Handshake reads `fm_access` HttpOnly cookie, verifies user session.
  - On `subscribe:workspace` or `subscribe:run`, server re-queries `memberships` (and verifies `run.workspaceId === wid`). Unauthorized join emits `error` and disconnects/refuses room join (`A04`).
  - Client tracks `lastSequence` per `runId`. If incoming event `sequence > lastSequence + 1` or on socket `reconnect`, client immediately calls `GET W/runs/:runId/events?after=${lastSequence}` and reconciles REST snapshot.
- **Analytics Aggregation:**
  - Computes daily buckets using MongoDB `$dateTrunc` / `$dateToString` with `timezone: workspace.timezone`.
  - Invalidates Redis key `analytics:${workspaceId}:*` when worker publishes terminal `run.status` event.

## 7. Database Schemas, Indexes & Migrations
- **Migration `0009_analytics_indexes.ts`:**
  - `runs`: `{ workspaceId: 1, status: 1, createdAt: -1 }`, `{ workspaceId: 1, endedAt: -1 }`.
  - `nodeAttempts`: `{ workspaceId: 1, status: 1, errorCode: 1, createdAt: -1 }`.

## 8. API Endpoints with Request & Response Schemas
- `GET /api/v1/workspaces/:wid/runs/:id/events?after=0&limit=100` -> `200 { data: RunEventDto[] }`.
- `GET /api/v1/workspaces/:wid/runs/:id/logs?severity&cursor&limit` -> `200 { data: LogEntryDto[], meta: { nextCursor } }`.
- `GET /api/v1/workspaces/:wid/runs/:id/nodes/:nodeId` -> `200 { data: { nodeRun, attempts, redactedInput, redactedOutput } }`.
- `GET /api/v1/workspaces/:wid/dashboard?from&to` -> `200 { data: DashboardSummaryDto }`.
- `GET /api/v1/workspaces/:wid/analytics?from&to&groupBy=day` -> `200 { data: AnalyticsReportDto }`.
- `GET /api/v1/workspaces/:wid/analytics/export?from&to` -> `200 text/csv` (`Content-Disposition: attachment`).

## 9. Authentication & Authorization Requirements
- Socket.IO handshake & room joins enforce tenant membership; cross-tenant `runId` subscription rejected (`A04`).
- All streamed payloads, logs, and CSV exports pass through `redactSensitive` and never include secrets.

## 10. Real-Time Event Requirements
- Events streamed: `run.created`, `run.status`, `node.started`, `node.completed`, `node.failed`, `node.retry`, `notification.created`.
- Polling fallback (`5s` interval) activates automatically if Socket.IO connection drops.

## 11. Error Handling, Security & Rollback Requirements
- **CSV Injection Guard:** Prefix any cell starting with `=`, `+`, `-`, `@`, `\t`, `\r` with `'`.
- **XSS Guard:** Logs and JSON previews rendered inside `<pre>` / text nodes only.
- **Rollback Strategy:** Disable Socket.IO server mount (clients gracefully fall back to REST polling); revert `0009` indexes.

## 12. Unit, Integration, API & End-to-End Testing
- **Unit (`vitest`):** Sequence gap detection & reorder buffer, CSV formula-injection escaping, analytics success rate & p95 math, timezone bucketing.
- **Integration (`supertest` + `socket.io-client` + real Mongo RS + Redis):**
  - **A04 (Socket):** User from Workspace A tries joining `workspace:B` or `run:B` -> rejected.
  - **R07:** Disconnect socket mid-run -> worker completes nodes -> reconnect socket -> client detects sequence gap, fetches `GET /events?after=...`, reconciles all events in exact sequence with zero missing steps.
  - **D01:** Empty workspace dashboard returns exact zeros; after running 3 succeeded + 1 failed runs, dashboard & analytics KPIs match `runs` collection 100%.
- **E2E (`playwright`):** Trigger workflow -> watch live Execution Detail timeline transition `Running` -> `Succeeded` without manual refresh -> reload page and confirm timeline & logs persist -> verify Dashboard & Analytics charts + CSV export download.

## 13. Postman Testing Instructions
1. Run folder `10 - Execution Centre & Analytics`.
2. Verify `GET /runs/:runId/events?after=0` returns strictly monotonic `sequence` (`1, 2, 3...`).
3. Verify `GET /runs/:runId/logs` returns redacted logs.
4. Verify `GET /dashboard` and `GET /analytics` match run counts; `GET /analytics/export` returns `200 text/csv`.

## 14. Terminal Commands & Expected Results
```powershell
pnpm db:migrate
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration -- realtime-analytics.integration.test.ts
pnpm test:e2e -- tests/e2e/execution-analytics.spec.ts
pnpm exec newman run docs/postman/FlowMate.postman_collection.json -e docs/postman/local.postman_environment.json --folder "10 - Execution Centre & Analytics"
```
- **Expected Results:** R07 socket gap-replay passes, D01 dashboard/analytics match DB ledger, live Execution Centre Playwright test passes.

## 15. Acceptance Criteria & Completion Checklist
- [ ] Socket.IO with Redis adapter authenticates handshake & authorizes workspace/run rooms.
- [ ] Monotonic sequence gap detection + REST replay (`?after=sequence`) + poll fallback verified (`R07`).
- [ ] `/w/:slug/executions`, `/executions/:runId`, `/dashboard`, and `/analytics` (with CSV export) backed 100% by real persisted runs (`D01`).
- [ ] Zero fake metrics or unconfigured Time Saved fabrications.
