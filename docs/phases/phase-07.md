# Phase 07 — Durable Runtime Engine, Transactional Outbox, BullMQ Worker & Manual Runs

## 1. Phase Objectives & Prerequisites
> **v0.1 Focus Rule:** Complete this single killer end-to-end loop **before** building billing, marketplaces, or extra integrations: `Manual / Webhook Trigger → Validate → HTTP / MongoDB / Slack → Fail Step → Resume From Failed Step Without Repeating Completed Effects`. Pull core **Safe Checkpoint Resume** forward alongside the basic Execution Timeline right after this phase.

- **Objective:** Build FlowMate's durable, inspectable workflow execution engine: run/node state machines in `packages/engine`, bounded `foreach` & `join` orchestration, core logic node executors (`manual` trigger, `validate`, `transform`, `condition`, `delay`), encrypted payload storage + log redaction, transactional outbox bridging MongoDB writes to BullMQ, isolated `apps/worker` processor claiming nodes via conditional lease + fencing tokens, and background reconciliation for missed dispatches and expired leases.
- **Prerequisites:** Phase 05 (immutable `workflowVersions`, `packages/engine` validator, `packages/nodes` registry) and Phase 01 (MongoDB RS + Redis).

## 2. Dependencies on Previous and Upcoming Phases
- **Depends on:** Phase 01, Phase 05.
- **Feeds into:**
  - **Phase 08:** Adds webhook & schedule triggers, credential vault, HTTP & MongoDB adapters onto this worker runtime.
  - **Phase 10:** Streams `runEvents` & `logs` generated here over Socket.IO to Execution Centre.
  - **Phase 11:** Adds advanced retry matrix, DLQ, effect reconciliation, cancellation, checkpoint resume, and simulation onto this engine.

## 3. Technologies & Packages Required
- **Backend (`apps/api`, `apps/worker`, `packages/engine`):** `bullmq`, `ioredis`, `mongodb` (transactions, change streams or polling outbox), `ulidx` or `crypto.randomUUID` (correlation & run IDs), `json-schema` / `ajv` or `zod`.
- **Storage Abstraction:** Local encrypted blob store adapter (for dev) + S3-compatible interface (`@aws-sdk/client-s3` optional for staging/prod) for payloads > 64KB (capped at 1MB).

## 4. Exact Files & Folders to Create or Modify
- **Modify `packages/contracts/src/`:**
  - `execution.ts` (`RunState`: `queued | running | waiting | succeeded | failed | cancelled | timed_out`; `NodeState`: `pending | ready | running | retry_scheduled | waiting | succeeded | failed | skipped | cancelled`; `RunDto`, `NodeRunDto`, `NodeAttemptDto`, `RunEventDto`, `LogEntryDto`, `TriggerRunRequest`)
- **Create `packages/engine/src/`:**
  - `state-machine.ts` (valid transitions for runs & nodes, terminal completion derivation from reachable nodes, branch skipping when `condition` routes false, `join` readiness evaluation, bounded `foreach` iteration expansion with max item cap e.g. `100`)
  - `mapping.ts` (safe runtime evaluator resolving `{{trigger.*}}`, `{{nodes.<id>.output.*}}`, `{{loop.item}}`, `{{loop.index}}` against frozen step outputs)
  - `redaction.ts` (`redactSensitive(obj, secretValues?)` scrubbing `authorization`, `token`, `secret`, `password`, `apiKey`, `cookie`, and known credential values)
- **Create `packages/nodes/src/executors/`:**
  - `manual.ts`, `validate.ts`, `transform.ts`, `condition.ts`, `delay.ts`
- **Create `apps/api/src/`:**
  - `repositories/run.repo.ts`, `repositories/nodeRun.repo.ts`, `repositories/nodeAttempt.repo.ts`, `repositories/runEvent.repo.ts`, `repositories/log.repo.ts`, `repositories/payload.repo.ts`, `repositories/outbox.repo.ts`
  - `services/execution.service.ts` (starts run in transaction, enforces `Idempotency-Key` + body hash `409` check, writes `runs` + initial `nodeRuns` + `outbox` `run.dispatch`)
  - `services/payloadStorage.service.ts` (AES-GCM encrypted payload blobs)
  - `middleware/idempotency.ts`
  - `controllers/execution.controller.ts`, `routes/execution.routes.ts`
  - `scripts/migrations/0006_runtime_collections.ts`
- **Create `apps/worker/src/`:**
  - `outbox/dispatcher.ts` (claims pending `outbox` rows atomically and enqueues deterministic BullMQ jobs `jobId = run:${runId}:node:${nodeId}:attempt:${attempt}`)
  - `processors/run.processor.ts` (initializes/schedules ready root nodes)
  - `processors/node.processor.ts` (claims `nodeRun` with lease `leaseUntil` & `$inc: { fence: 1 }`, resolves mappings, executes adapter with `AbortController` deadline, commits `nodeAttempts` + `nodeRuns` + `runEvents` + `logs` + next `outbox` in MongoDB transaction)
  - `scheduler/reconciler.ts` (recovers missed `outbox` rows, expired worker leases, and due `delay` `wakeAt` timers without holding worker slots)
- **Modify `docs/openapi.yaml`** & `docs/postman/FlowMate.postman_collection.json`.

## 5. Frontend Screens & Component Requirements
- Minimal wiring in Phase 07 (full Execution Centre UI is Phase 10):
  - Wire `"Test Workflow"` button in Studio (Phase 06) and `"Run Manually"` button on `/w/:slug/workflows` to call `POST /api/v1/workspaces/:wid/workflows/:id/test` or `/run` and display the returned `runId` + status badge/toast (linking to `/w/:slug/executions/:runId`).

## 6. Backend Services & Business Logic
- **Transactional Run Creation:**
  1. Check `Idempotency-Key` header (scoped to `actorId + workspaceId + route`). If key exists with same SHA-256 request body hash -> return existing `202` `{ runId, status }`; if body hash differs -> `409 IDEMPOTENCY_CONFLICT`.
  2. Verify workflow is `active` (for `/run`) or has valid `draftGraph`/`activeVersion` (for `/test` sandbox/manual run). Check payload size `<= 1MB` (`413` if exceeded).
  3. Inside MongoDB transaction: store trigger input in `payloads` (encrypted), insert `runs` (`status: "queued"`, pinned `workflowVersionId`, `correlationId`, `deadlineAt`), insert initial `nodeRuns` (`pending` / `ready` for trigger), insert `runEvents` (`sequence: 1`, `run.created`), and insert `outbox` (`eventType: "dispatch_run"`).
- **Worker Node Claim & Fencing:**
  - Worker performs conditional update: `findOneAndUpdate({ runId, nodeId, state: { $in: ["ready", "retry_scheduled"] }, $or: [{ leaseUntil: null }, { leaseUntil: { $lt: now } }] }, { $set: { state: "running", leaseUntil: now + 60s }, $inc: { fence: 1 } })`.
  - Commits only if `fence` matches the claimed fence token—preventing zombie workers from overwriting state after lease expiration!
- **Delay Node (No Worker Hold):**
  - `delay` node persists `state: "waiting"`, `wakeAt = now + durationMs`, `run.status: "waiting"` (if no other active parallel branch), and frees the worker immediately. `reconciler.ts` / timer scheduler wakes due nodes via `outbox`.
- **Bounded Foreach & Join:**
  - `foreach` validates array length `<= maxIterations` (default `100`), executes child subgraph items sequentially or bounded parallel (`maxConcurrency: 5`), collects results into array output.
  - `join` inspects all reachable upstream predecessors; transitions to `ready` only once all reachable predecessors are terminal (`succeeded` or `skipped` per failure policy).

## 7. Database Schemas, Indexes & Migrations
- **`runs`:** `_id`, `workspaceId`, `workflowId`, `versionId`, `status`, `triggerType`, `triggerKey`, `triggerPayloadRef`, `correlationId`, `parentRunId`, `deadlineAt`, `startedAt`, `endedAt`, `nextSequence` (`int`), `usageReservationId`, `createdAt`, `updatedAt`.
  - Indexes: `{ workspaceId: 1, createdAt: -1 }`, `{ workflowId: 1, createdAt: -1 }`, `{ status: 1, deadlineAt: 1 }`, `{ workspaceId: 1, triggerKey: 1 }` (`unique: true, partialFilterExpression: { triggerKey: { $type: "string" } }`).
- **`nodeRuns`:** `_id`, `workspaceId`, `runId`, `nodeId`, `nodeType`, `state`, `fence` (`int`), `leaseUntil` (`Date | null`), `wakeAt` (`Date | null`), `attempts` (`int`), `outputRef` (`ObjectId | null`), `errorCode`, `startedAt`, `endedAt`.
  - Indexes: `{ runId: 1, nodeId: 1 }` (`unique: true`), `{ state: 1, leaseUntil: 1 }`, `{ state: 1, wakeAt: 1 }`.
- **`nodeAttempts`:** `_id`, `workspaceId`, `runId`, `nodeId`, `attempt` (`int`), `status`, `inputRef`, `outputRef`, `errorCode`, `errorMessage`, `timings` (`{ queuedMs, executionMs }`), `effectKey`, `createdAt`.
  - Indexes: `{ runId: 1, nodeId: 1, attempt: 1 }` (`unique: true`).
- **`runEvents`:** `_id`, `workspaceId`, `runId`, `sequence` (`int`), `type`, `data` (redacted), `occurredAt`.
  - Indexes: `{ runId: 1, sequence: 1 }` (`unique: true`), `{ workspaceId: 1, occurredAt: -1 }`.
- **`logs`:** `_id`, `workspaceId`, `runId`, `nodeId`, `severity` (`"info" | "warn" | "error"`), `message` (redacted), `timestamp`, `expiresAt`.
  - Indexes: `{ runId: 1, timestamp: 1 }`, `{ expiresAt: 1 }` (`expireAfterSeconds: 0`).
- **`payloads`:** `_id`, `workspaceId`, `runId`, `encryptedBlob`, `nonce`, `keyVersion`, `sizeBytes`, `checksum`, `expiresAt`, `createdAt`.
  - Indexes: `{ workspaceId: 1, runId: 1 }`, `{ expiresAt: 1 }` (`expireAfterSeconds: 0`).
- **`outbox`:** `_id`, `eventId` (`string`), `workspaceId`, `topic`, `status` (`"pending" | "dispatched" | "failed"`), `attempts`, `nextAttemptAt`, `leaseUntil`, `payload`, `createdAt`.
  - Indexes: `{ eventId: 1 }` (`unique: true`), `{ status: 1, nextAttemptAt: 1 }`.
- **`idempotencyRecords`:** `_id`, `scopeKey` (`string`), `bodyHash`, `statusCode`, `responseBody`, `expiresAt`.
  - Indexes: `{ scopeKey: 1 }` (`unique: true`), `{ expiresAt: 1 }` (`expireAfterSeconds: 0`).

## 8. API Endpoints with Request & Response Schemas
- `POST /api/v1/workspaces/:wid/workflows/:id/run` (Headers: `Idempotency-Key` optional/recommended) -> `{ input?: Record<string, unknown> }` -> `202 { data: { runId, status: "queued", correlationId } }`.
- `POST /api/v1/workspaces/:wid/workflows/:id/test` -> `{ input?: Record<string, unknown> }` -> `202 { data: { runId, status: "queued", mode: "test" } }`.
- `GET /api/v1/workspaces/:wid/runs?status&workflowId&cursor&limit` -> `200 { data: RunDto[], meta: { nextCursor } }`.
- `GET /api/v1/workspaces/:wid/runs/:id` -> `200 { data: RunDetailDto }`.
- `GET /api/v1/workspaces/:wid/runs/:id/nodes` -> `200 { data: NodeRunDto[] }`.

## 9. Authentication & Authorization Requirements
- `editor`, `admin`, `owner`: can trigger `/run` and `/test`. `viewer` receives `403`.
- Worker executes strictly with pinned `workflowVersionId` and `workspaceId` context; never accepts client-supplied state transitions.

## 10. Real-Time Event Requirements
- Worker & API append monotonic `sequence` `runEvents` (`run.created`, `run.status`, `node.started`, `node.completed`, `node.failed`) to `runEvents` and `outbox` inside the same MongoDB transaction (Socket.IO delivery wired in Phase 10).

## 11. Error Handling, Security & Rollback Requirements
- **Zero `eval`:** Expression mapper accesses plain objects via `Object.hasOwn` only.
- **Payload Cap:** Reject trigger payloads `> 1MB` (`413 PAYLOAD_TOO_LARGE`).
- **Node & Run Timeouts:** Default node timeout `30s`, run timeout `5m` (excluding `waiting` time).
- **Rollback Strategy:** Drain BullMQ queues, stop `apps/worker`, revert `0006` migration collections.

## 12. Unit, Integration, API & End-to-End Testing
- **Unit (`vitest`):** DAG state transitions, condition `true/false` branch skipping, `join` completion across skipped branches, bounded `foreach` loop cap, restricted `{{nodes...}}` mapping, log redaction.
- **Integration (`supertest` + real Mongo RS + Redis + `apps/worker`):**
  - **W05:** Same `Idempotency-Key` + same body -> returns identical `runId` (only 1 `runs` doc); different body -> `409`.
  - **R02:** Execute workflow with `condition` -> false branch marked `skipped`, `join` completes, run reaches `succeeded`.
  - Duplicate BullMQ dispatch / stale fence token -> rejected cleanly without duplicate state commit.
  - `delay` node (`2s`) releases worker (`waiting`) and resumes via scheduler to `succeeded`.
- **Load Baseline (`L01` prep):** Enqueue 25 concurrent manual runs and verify zero lost runs.

## 13. Postman Testing Instructions
1. Run folder `07 - Runtime & Manual Runs`.
2. Set `Idempotency-Key` in Pre-request Script; `POST /workflows/:id/run` -> assert `202` and capture `runId`.
3. Re-send identical request with same `Idempotency-Key` -> assert identical `runId`; send modified body with same key -> assert `409`.
4. Poll `GET /runs/:runId` (bounded max 10 retries) until `data.status === "succeeded"`, then assert `GET /runs/:runId/nodes` shows expected `succeeded`/`skipped` states.

## 14. Terminal Commands & Expected Results
```powershell
pnpm db:migrate
pnpm lint
pnpm typecheck
pnpm test -- packages/engine packages/nodes
pnpm test:integration -- runtime.integration.test.ts
pnpm build
pnpm exec newman run docs/postman/FlowMate.postman_collection.json -e docs/postman/local.postman_environment.json --folder "07 - Runtime & Manual Runs"
```
- **Expected Results:** Outbox -> BullMQ -> Worker executes real manual runs end-to-end; W05 and R02 pass; zero duplicate state commits.

## 15. Acceptance Criteria & Completion Checklist
- [ ] Transactional outbox + deterministic BullMQ job IDs + conditional lease/fencing token verified.
- [ ] `manual`, `validate`, `transform`, `condition`, `delay`, `foreach`, and `join` execute deterministically.
- [ ] `delay` persists `wakeAt` and releases worker without blocking concurrency slots.
- [ ] Payloads encrypted at rest (`<=1MB`) and secrets redacted in logs/events.
- [ ] W05 & R02 integration + Newman tests pass.

## 16. v0.1 Killer Loop & Self-Hosting Blueprint
### 16.1 Exact v0.1 End-to-End Acceptance Loop
Before spending time on billing, marketplace, or extra OAuth integrations, Phase 07 + early Phase 11 must prove this **single end-to-end scenario live against real MongoDB RS + Redis + Worker**:
1. Create workflow: `Trigger (Manual/Webhook) → Validate → Step A (DB Write / HTTP) → Step B (Simulated 500 or real failure) → Step C (Notify)`.
2. Run execution (`POST /run`) → `Step A` commits `succeeded` with durable checkpoint output; `Step B` fails with structured error code & redacted output; `Step C` remains `pending`.
3. Fix the failure cause (or provide `inputOverride` on `Step B` in the resume dialog).
4. Click **Resume from `Step B`** → creates linked run (`parentRunId` set, **same pinned `workflowVersionId`**):
   - `Step A` is copied as `succeeded` (`reusedFromRunId` set) and is **NOT re-executed**.
   - `Step B` runs with updated input/credential and succeeds.
   - `Step C` executes and run reaches `succeeded`.

### 16.2 Explicit Migration Number Alignment
- Since `0001`–`0006` exist on `main` and Phase 05 uses `0007_workflow_collections.ts`, Phase 07's runtime migration **must** be named **`scripts/migrations/0008_runtime_collections.ts`** (not `0006`).

### 16.3 One-Command Self-Hosting (`docker-compose.yml`, planned for v1.0)
- Keep Windows no-Docker development (Atlas + WSL2 Redis) supported.
- Add `infra/docker-compose.yml` running: `mongo` (single-node replica set `rs0` auto-initiated), `redis`, `api` (port `4000`), `worker`, and `web` (port `3000`) so any developer cloning FlowMate can run `docker compose up` in one command.
