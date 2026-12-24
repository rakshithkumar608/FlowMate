# Phase 11 — Reliability, Recovery, Effect Reconciliation & Simulation Sandbox

## 1. Phase Objectives & Prerequisites
> **Signature Differentiator (Pulled Forward Into v0.1):** Safe Checkpoint Resume is FlowMate's primary wedge against n8n/Zapier. Support:
> - **Explicit node badges:** `Succeeded (checkpoint saved)`, `Failed (safe to resume)`, and `Uncertain Effect (verify provider before retry)`.
> - **Optional `inputOverride` on resume:** Let developers fix a bad payload/JSON right on the failed step and resume without editing or re-publishing the whole workflow.
> - **Interactive "Break It & Resume" public sandbox** (v1.0 launch demo): 20-second no-signup walkthrough showing failure + duplicate-free checkpoint resume.

- **Objective:** Deliver FlowMate's signature reliability differentiator: transient vs. non-retryable failure classification (`429`/`Retry-After`/network vs. `401`/`422`), Dead-Letter Queue (DLQ) handling, cooperative run cancellation (`AbortSignal`), the **Effect Intent Ledger** (`effectLedger`) for external side-effect reconciliation (`uncertain` outcome detection when a worker crashes after calling a provider), **Checkpoint-Preserving Resume** (`POST W/runs/:id/resume`) creating linked runs from the pinned version with explicit acknowledgement of uncertain/non-idempotent effects, and the **Simulation Sandbox** (`/w/:slug/workflows/:id/simulation`) executing workflows with zero external side effects.
- **Prerequisites:** Phase 08 (Credentials/HTTP/Mongo), Phase 09 (External adapters), Phase 10 (Execution Centre UI).

## 2. Dependencies on Previous and Upcoming Phases
- **Depends on:** Phase 08, Phase 09, Phase 10.
- **Feeds into:**
  - **Phase 12:** Approval resume & cancellation integrate cleanly with this recovery state machine.
  - **Phase 15:** Billing quota policy applies cleanly to linked recovery runs vs. retries (retries within same run not billed again; linked recovery runs count per published policy).

## 3. Technologies & Packages Required
- **Backend (`packages/engine`, `apps/worker`, `apps/api`):** BullMQ Dead-Letter / failed-job hooks, `AbortController`, deterministic `effectKey = sha256(workspaceId + runId + nodeId + attempt)` / stable provider idempotency keys.
- **Frontend (`apps/web`):** `@xyflow/react` (read-only simulation visualizer), JSON fixture editor.

## 4. Exact Files & Folders to Create or Modify
- **Modify `packages/contracts/src/`:**
  - `execution.ts` (`ResumeRunRequest`: `{ fromNodeId, acknowledgeUncertainEffects: boolean }`, `CancelRunResponse`, `SimulateWorkflowRequest`, `SimulationResultDto`, `EffectLedgerDto`)
- **Create/Modify `packages/engine/src/`:**
  - `retry-policy.ts` (classifies errors: `RATE_LIMITED`/`429` -> respect `Retry-After` + jitter; `NETWORK_ERROR`/`502`/`503`/`504` -> exponential backoff + jitter; `AUTH_FAILED`/`401`/`403`/`VALIDATION_ERROR`/`422`/`SSRF_BLOCKED` -> terminal immediate fail; max attempts & max duration caps)
  - `recovery.ts` (`computeResumePlan(versionGraph, priorNodeRuns, fromNodeId)` — verifies `fromNodeId` predecessors succeeded or were skipped, identifies downstream nodes to rerun, flags any `uncertain` or `non_idempotent` nodes at or downstream of `fromNodeId`)
- **Create/Modify `apps/api/src/` & `apps/worker/src/`:**
  - `repositories/effectLedger.repo.ts`, `repositories/deadLetter.repo.ts`
  - `services/recovery.service.ts` (`cancelRun`, `resumeRun`, `reconcileUncertainEffects`)
  - `services/simulation.service.ts` (runs `GraphValidator`, mapping, logic nodes, and fixture/sandbox adapters completely in-memory/ephemeral without touching real `credentials` or external provider endpoints)
  - `apps/worker/src/processors/node.processor.ts` (writes `effectLedger` `intent` BEFORE external call -> executes adapter -> writes `committed` or triggers `reconcile(effectKey)` on lease recovery; checks `run.cancelRequestedAt` + Redis cancel pub/sub channel to trigger `AbortController.abort()`)
  - `apps/worker/src/scheduler/dlq-monitor.ts` (records exhausted BullMQ dispatch jobs into `deadLetters` & emits operational alert/log)
  - `scripts/migrations/0010_effect_ledger_dlq.ts`
- **Create/Modify `apps/web/src/`:**
  - `features/executions/resume-run-dialog.tsx` (shows preserved completed checkpoints, selected failed/downstream node, explicit warning & checkbox if uncertain or non-idempotent effects like Gmail exist, plus Cancel Run confirmation dialog)
  - `features/simulation/simulation-workspace.tsx` (sample JSON input editor, fixture overrides per node, `"Run Simulation"` button, step-by-step simulated output & `"Zero production side effects"` banner)
  - `app/(app)/w/[slug]/workflows/[id]/simulation/page.tsx`
- **Modify `docs/openapi.yaml`** & `docs/postman/FlowMate.postman_collection.json`.

## 5. Frontend Screens & Component Requirements
- **Execution Detail (`/w/:slug/executions/:runId` — extending Phase 10 `refimages/Execution.png`):**
  - `"Cancel Run"` button (shown when `queued | running | waiting`) -> warns `"In-flight external calls may already have completed"` and calls `POST /cancel`.
  - `"Retry from node"` / `"Resume Execution"` card (shown when `failed` or `timed_out`) -> lets user pick `fromNodeId`, displays which completed checkpoints will be preserved, and if `uncertain` or `non_idempotent` nodes exist, displays a warning requiring explicit acknowledgement checkbox (`acknowledgeUncertainEffects: true`).
  - Uncertain effect badge (`"Uncertain Outcome — Verify Provider"`) on timeline steps where worker crashed mid-effect.
- **Simulation Page (`/w/:slug/workflows/:id/simulation`):**
  - Sample trigger JSON payload editor + optional mock fixture overrides per external action node (`HTTP`, `MongoDB`, `Slack`, `Gmail`, etc.).
  - Visual execution trace + node-by-node simulated input/output inspector + graph validation errors.
  - Explicitly marked `"Simulation Sandbox — No external APIs or real credentials invoked"`.

## 6. Backend Services & Business Logic
- **Effect Intent Ledger & Crash Recovery (`R04`):**
  1. Before calling external adapter (`sideEffectClass !== "none"`), worker inserts/updates `effectLedger` `{ workspaceId, effectKey, runId, nodeId, state: "intent", provider, idempotencyKey, createdAt }`.
  2. External call executes using `idempotencyKey` (for HTTP `Idempotency-Key` header, Slack/GitHub/Mongo lookup keys where supported).
  3. On success, worker atomically commits `effectLedger.state = "committed"` + `nodeRuns.state = "succeeded"` + `outbox` in MongoDB transaction.
  4. If worker crashes/loses lease **between step 2 and step 3**, lease reconciler finds `effectLedger.state === "intent"` for expired node lease:
     - If adapter implements `reconcile(effectKey)` (e.g., GitHub search by marker/Mongo lookup), attempts provider lookup to confirm `committed` vs `not_executed`.
     - Otherwise marks `effectLedger.state = "uncertain"` and `nodeRun.state = "failed"` (`errorCode: "UNCERTAIN_EXTERNAL_EFFECT"`). **Never** blindly auto-retries non-idempotent calls (e.g., Gmail send).
- **Checkpoint Resume (`R05`):**
  - `POST W/runs/:id/resume`:
    1. Verifies original run is `failed` or `timed_out`, loads original pinned `workflowVersionId` (changed graph requires a new run, never mutates historical run!).
    2. Validates `fromNodeId` via `computeResumePlan`. If any node has `uncertain` state or `non_idempotent` replay risk and `acknowledgeUncertainEffects !== true`, returns **`409 UNCERTAIN_EFFECT_CONFIRMATION_REQUIRED`** with details.
    3. In transaction, creates a new linked run (`parentRunId: originalRun._id`, `versionId: originalRun.versionId`), copies `succeeded`/`skipped` `nodeRuns` & `outputRef` checkpoints for upstream nodes not downstream of `fromNodeId`, sets `fromNodeId` `state: "ready"`, records audit event (`run.resumed` including any credential update notice), and enqueues via `outbox`.
- **Cooperative Cancellation (`R06`):**
  - `POST W/runs/:id/cancel`: Marks `runs.status = "cancelled"`, cancels pending/ready/waiting `nodeRuns` (`state: "cancelled"`), publishes `cancel:${runId}` over Redis so active worker invokes `AbortController.abort()`, and audits any in-flight node as potential external effect uncertainty.

## 7. Database Schemas, Indexes & Migrations
- **`effectLedger`:** `_id`, `workspaceId`, `effectKey` (`string`), `runId`, `nodeId`, `provider`, `sideEffectClass`, `idempotencyKey`, `state` (`"intent" | "committed" | "uncertain" | "reconciled_absent"`), `externalRef` (`string | null`), `createdAt`, `updatedAt`.
  - Indexes: `{ workspaceId: 1, effectKey: 1 }` (`unique: true`), `{ runId: 1, nodeId: 1 }`.
- **`deadLetters`:** `_id`, `workspaceId`, `runId`, `nodeId`, `jobId`, `attemptsMade`, `errorCode`, `errorMessage`, `resolvedAt`, `createdAt`.
  - Indexes: `{ workspaceId: 1, resolvedAt: 1, createdAt: -1 }`.

## 8. API Endpoints with Request & Response Schemas
- `POST /api/v1/workspaces/:wid/runs/:id/cancel` -> `200 { data: { runId, status: "cancelled", uncertainNodes: string[] } }`.
- `POST /api/v1/workspaces/:wid/runs/:id/retry` (alias/convenience retrying failed node(s)) -> `202 { data: { runId, parentRunId } }`.
- `POST /api/v1/workspaces/:wid/runs/:id/resume` -> `{ fromNodeId, acknowledgeUncertainEffects?: boolean }` -> `202 { data: { runId, parentRunId, status: "queued" } }` or `409 { error: { code: "UNCERTAIN_EFFECT_CONFIRMATION_REQUIRED", details } }`.
- `POST /api/v1/workspaces/:wid/workflows/:id/simulate` -> `{ input: Record<string, unknown>, fixtures?: Record<string, unknown> }` -> `200 { data: SimulationResultDto }`.

## 9. Authentication & Authorization Requirements
- `editor`, `admin`, `owner` can cancel, resume, and simulate workflows. `viewer` receives `403`.
- Resume respects current credential authorization (cannot resume if current user lacks access or credential revoked—fails cleanly with actionable error).

## 10. Real-Time Event Requirements
- Linked resumed runs emit `run.created` (with `parentRunId`) and standard `node.*` events; cancellation emits `run.status` (`cancelled`) immediately to active subscribers.

## 11. Error Handling, Security & Rollback Requirements
- **Zero Side-Effect Guarantee in Simulation (`R08`):** Simulation engine replaces all external `NodeAdapter.execute` calls with `FixtureSandboxExecutor` and disables network access for adapters; CI test spies assert zero outbound HTTP/provider calls.
- **Rollback Strategy:** Revert `0010` collections and disable `/resume`, `/cancel`, `/simulate` routes.

## 12. Unit, Integration, API & End-to-End Testing
- **Unit (`vitest`):** `retry-policy` (429 + `Retry-After` vs 401 immediate fail), `computeResumePlan` (checkpoint preservation, downstream reset, uncertain effect detection).
- **Integration (`supertest` + real Mongo RS + Redis + Worker Fault Injection):**
  - **R03:** Stub provider returning `429` with `Retry-After: 1` -> `retry_scheduled` then `succeeded`; stub returning `401` -> immediate `failed`, zero retries.
  - **R04 (Fault Injection):** Kill/abort worker process immediately after external stub receives call but before Mongo commit -> lease expires -> reconciler flags `uncertain` (or reconciles via stub lookup) -> no blind duplicate call.
  - **R05:** Run fails at node 4 (after MongoDB node 3 succeeded) -> `POST /resume` with `fromNodeId: "node_4"` -> creates linked run `parentRunId`, node 3 NOT re-executed, node 4 executes and succeeds; if `uncertain` exists and `acknowledgeUncertainEffects: false` -> `409`.
  - **R06:** Cancel active run -> no downstream nodes scheduled; in-flight node aborted & audited.
  - **R08:** `POST /simulate` on workflow with Gmail/Slack/HTTP nodes -> returns simulated outputs; network spy confirms **0** real provider calls.
- **E2E (`playwright`):** Submit failing run -> inspect error in Execution Centre -> fix credential -> Resume from failed node in UI -> verify linked run preserves earlier green steps and succeeds -> run Simulation on `/simulation` page.

## 13. Postman Testing Instructions
1. Run folder `11 - Reliability & Recovery`.
2. Trigger failing run -> verify `failed` state -> `POST /runs/:id/resume` without acknowledgement when uncertain -> assert `409`; re-send with `acknowledgeUncertainEffects: true` -> assert `202` with `parentRunId`.
3. `POST /workflows/:id/simulate` -> assert `200` and verify simulated step outputs.

## 14. Terminal Commands & Expected Results
```powershell
pnpm db:migrate
pnpm lint
pnpm typecheck
pnpm test -- packages/engine
pnpm test:integration -- reliability.integration.test.ts
pnpm test:e2e -- tests/e2e/recovery-simulation.spec.ts
pnpm exec newman run docs/postman/FlowMate.postman_collection.json -e docs/postman/local.postman_environment.json --folder "11 - Reliability & Recovery"
```
- **Expected Results:** R03, R04, R05, R06, R08 all pass; worker-crash fault-injection test proves zero blind duplicate external effects.

## 15. Acceptance Criteria & Completion Checklist
- [ ] Retry policy differentiates transient/429 vs. credential/validation failures (`R03`).
- [ ] Effect Intent Ledger prevents blind duplicate replay on worker crash (`R04`).
- [ ] Checkpoint-preserving `resume` creates linked `parentRunId` run with pinned version and uncertain-effect gate (`R05`).
- [ ] Cooperative `cancel` halts new nodes and audits uncertainty (`R06`).
- [ ] Simulation Sandbox executes full graph validation/mapping/fixtures with zero production effects (`R08`).

## 16. Detailed Signature Differentiator Specifications (v0.1 / v1.0)
### 16.1 Safe Checkpoint Resume With `inputOverride`
- **Extended Request Contract (`POST /api/v1/workspaces/:wid/runs/:id/resume`):**
  ```ts
  {
    fromNodeId: string;
    acknowledgeUncertainEffects?: boolean;
    inputOverride?: Record<string, unknown>; // Optional payload fix applied ONLY to fromNodeId for this recovery run
  }
  ```
- **Exact Server Rules:**
  1. Verify all upstream ancestors of `fromNodeId` are `succeeded` or `skipped` in the source run (`409 CHECKPOINT_INCOMPLETE` otherwise).
  2. Validate `inputOverride` size `<= 1MB` and scan against prototype-pollution keys (`__proto__`, `constructor`, `prototype`); persist encrypted in `payloads` and record `overrideApplied: true` + actor ID in `auditEvents` (redacted).
  3. Copy every ancestor `nodeRun` checkpoint into the linked recovery run with `reusedFromRunId: sourceRun._id` and `state: "succeeded"` so workers **never** re-execute them.
  4. If `fromNodeId` or any downstream node has an `effectLedger` record in `intent` / `uncertain` state (or `sideEffectClass === "non_idempotent"` after an ambiguous crash), return **`409 UNCERTAIN_EFFECT_CONFIRMATION_REQUIRED`** listing the affected node IDs unless `acknowledgeUncertainEffects === true`.
- **Exact UI Timeline Badges on `/w/:slug/executions/:runId`:**
  - `Succeeded (checkpoint saved)` — emerald badge
  - `Reused checkpoint` — mint/slate badge showing link to `parentRunId`
  - `Failed (safe to resume)` — red badge with **Resume from this step** button
  - `Uncertain Effect — verify provider before retry` — amber badge with mandatory acknowledgement checkbox + link to external effect metadata

### 16.2 "Break It & Resume" Interactive Public Sandbox (v1.0 Launch Demo)
- **Route:** `/demo` (linked from `"Try Live Recovery Demo"` button on `/`).
- **Zero-Signup Safety:** Runs strictly in-memory / ephemeral session (no writes to real tenant workspaces, zero real SMTP/Slack/HTTP calls, hard rate limit per IP).
- **Scripted 20-Second Flow:**
  1. User clicks **Run Sample Workflow** (`Webhook → Validate → Save Record → Send Slack Alert`).
  2. Step 1–3 succeed and display saved green checkpoints; **Step 4 intentionally fails** with a simulated `503 Service Unavailable`.
  3. User clicks **Resume from Step 4** → Steps 1–3 show **`Reused checkpoint (not re-run)`**; Step 4 retries and succeeds.
- **Explicit Labelling:** Banner clearly reads *"Interactive Sandbox — No real emails or external API calls are sent."* so FlowMate strictly honors the zero-fake-production-claims rule.
