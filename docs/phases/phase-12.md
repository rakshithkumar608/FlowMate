# Phase 12 — Human-in-the-Loop Approvals & Live Notifications

## 1. Phase Objectives & Prerequisites
- **Objective:** Implement durable Human-in-the-Loop Approval nodes (`approval`), persistent `approvals` records with redacted context and deadline expiry, atomic compare-and-set (`pending -> approved | rejected`) decision API requiring authenticated `approver` capability, asynchronous outbox resumption of waiting runs, automatic deadline expiry routing via scheduler, real-time notifications (`approval.requested`, `approval.decided`, `notification.created`), and the `/w/:slug/approvals` Approvals Centre UI.
- **Prerequisites:** Phase 10 (Socket.IO live notifications & Execution Centre), Phase 11 (durable `waiting` run state & scheduler wakeups).

## 2. Dependencies on Previous and Upcoming Phases
- **Depends on:** Phase 10, Phase 11.
- **Feeds into:**
  - **Phase 14:** Refines `approver` capability assignment in Team RBAC & audits every approval decision.
  - **Phase 15:** Included in the Section 15 End-to-End Live Demonstration (approval before Slack notification, approved by another authorized account).

## 3. Technologies & Packages Required
- **Backend:** MongoDB conditional atomic updates (`findOneAndUpdate`), BullMQ/reconciler timer expiry, `EmailService` (authenticated deep-link notification emails—**never** one-click unauthenticated approval tokens!).
- **Frontend:** `recharts` (Approval Overview donut chart matching `Approvels.png`), `@tanstack/react-query`, Socket.IO client listeners.

## 4. Exact Files & Folders to Create or Modify
- **Modify `packages/contracts/src/`:**
  - `approval.ts` (`ApprovalDto`, `ApprovalStatus`: `pending | approved | rejected | expired`, `ApprovalDecisionRequest`: `{ decision: "approved" | "rejected", comment?, expectedState: "pending" }`)
- **Create `packages/nodes/src/executors/approval.ts`:**
  - `approval` node executor: redacts context fields, resolves configured authorized approver userIds/roles, computes `deadlineAt`, writes `approvals` record + `approval.requested` notification/outbox, transitions `nodeRun` & `run` to `waiting` without holding worker thread.
- **Create `apps/api/src/`:**
  - `repositories/approval.repo.ts`
  - `services/approval.service.ts` (`decideApproval` atomic CAS + audit + outbox `approval.decided` resume; `expireOverdueApprovals` called by worker scheduler)
  - `controllers/approval.controller.ts`, `routes/approval.routes.ts`
  - `scripts/migrations/0011_approvals_collection.ts`
- **Modify `apps/worker/src/`:**
  - `scheduler/approval-expiry.ts` (scans `approvals` where `status === "pending"` and `deadlineAt <= now`, atomically sets `expired`, resumes run along `rejected`/`timeout` configured branch or fails run)
  - `processors/node.processor.ts` (handles `approval.resumed` payload routing to `approved` vs `rejected` output port)
- **Create `apps/web/src/`:**
  - `features/approvals/` (`approvals-page.tsx`, `approvals-kpi-cards.tsx`, `approvals-table.tsx`, `approval-detail-drawer.tsx`, `approval-decision-modal.tsx`, `approval-overview-chart.tsx`)
  - `app/(app)/w/[slug]/approvals/page.tsx`
- **Modify `docs/openapi.yaml`** & `docs/postman/FlowMate.postman_collection.json`.

## 5. Frontend Screens & Component Requirements
- **`/w/:slug/approvals` (`refimages/Approvels.png` + canonical emerald/white design system):**
  - **Design Override:** Use FlowMate **emerald `#059669` / mint `#D1FAE5`** palette instead of the blue `#2563EB` buttons in `Approvels.png`! Use the canonical `AppShell` sidebar (do **not** add `Logs` to sidebar).
  - 4 real KPI cards: `Pending Approvals`, `Approved`, `Rejected`, `Total Requests` (including `Expired` tab/badge).
  - Tabs: `Pending`, `Approved`, `Rejected`, `Expired`, `All Requests`.
  - Search & Filters: Search title/workflow, Workflow filter, Requested by filter, Date range.
  - Row & Detail Drawer: Shows workflow name, run link (`/w/:slug/executions/:runId`), redacted context JSON, deadline countdown, Priority badge, and `Approve` / `Reject` actions (only enabled if current user is an assigned authorized approver with `approval:decide` capability).
  - Decision Modal: Optional/required comment field, confirms decision, handles `409` if another approver already decided concurrently.
  - Right column: `Approval Overview` donut chart & `Recent Activity` feed from real persisted `approvals` / `auditEvents`.
  - Live sidebar badge on `Approvals` updates automatically via Socket.IO `approval.requested` / `approval.decided`.

## 6. Backend Services & Business Logic
- **Atomic Decision Compare-and-Set (`P01`):**
  ```ts
  // Inside MongoDB transaction
  const updated = await approvalsCol.findOneAndUpdate(
    { _id: approvalId, workspaceId, status: "pending", deadlineAt: { $gt: now } },
    { $set: { status: decision, decidedBy: actorId, decisionComment: comment, decidedAt: now, updatedAt: now } },
    { session, returnDocument: "after" }
  );
  ```
  - If `updated` is null: look up current approval doc. If already `approved`/`rejected`/`expired`, return **`409 APPROVAL_ALREADY_DECIDED`** (or idempotent existing result if same actor & same decision per `expectedState` semantics—Blueprint Sec. 7 says: *"duplicate requests return existing result"* when `expectedState` already resolved or `409` on conflicting concurrent race; let's handle same-actor retry cleanly and conflicting concurrent actor with `409` + current state!).
  - Inside same transaction: insert `auditEvents` (`approval.decided`), insert `notifications`, update `nodeRun` state, and insert `outbox` (`resume_approval_node`) -> Worker routes edge (`approved` or `rejected` port) and advances DAG!
- **No Unauthenticated Email Link Approval:**
  - Email notifications contain `https://app.flowmate.dev/w/:slug/approvals?id=:approvalId`, which requires full authenticated session + workspace membership + `approval:decide` capability.

## 7. Database Schemas, Indexes & Migrations
- **`approvals`:** `_id`, `workspaceId`, `runId`, `nodeId`, `workflowId`, `title`, `priority` (`"low" | "medium" | "high"`), `status` (`"pending" | "approved" | "rejected" | "expired"`), `authorizedApproverIds` (`ObjectId[]`), `redactedContext` (`Record<string, unknown>`), `timeoutAction` (`"reject_branch" | "fail_run"`), `deadlineAt` (`Date`), `decidedBy` (`ObjectId | null`), `decisionComment` (`string | null`), `decidedAt` (`Date | null`), `createdAt`, `updatedAt`.
  - Indexes: `{ workspaceId: 1, status: 1, deadlineAt: 1 }`, `{ runId: 1, nodeId: 1 }` (`unique: true`).

## 8. API Endpoints with Request & Response Schemas
- `GET /api/v1/workspaces/:wid/approvals?status&workflowId&cursor&limit` -> `200 { data: ApprovalDto[], meta: { counts, nextCursor } }`.
- `GET /api/v1/workspaces/:wid/approvals/:id` -> `200 { data: ApprovalDto }`.
- `POST /api/v1/workspaces/:wid/approvals/:id/decision` -> `{ decision: "approved" | "rejected", comment?: string, expectedState: "pending" }` -> `200 { data: ApprovalDto }` (or `409` on state conflict, `403` if user lacks `approval:decide` or isn't in `authorizedApproverIds`).

## 9. Authentication & Authorization Requirements
- Must hold active workspace membership AND `approval:decide` capability AND (if node specifies specific `authorizedApproverIds`) be listed in `authorizedApproverIds`.
- `viewer` or unassigned `editor` attempting decision receives `403 FORBIDDEN`.
- Unauthenticated `GET`/`POST` returns `401`.

## 10. Real-Time Event Requirements
- Socket.IO emits `approval.requested`, `approval.decided`, and `notification.created` to `workspace:{id}` and `run:{id}` rooms.

## 11. Error Handling, Security & Rollback Requirements
- **Context Redaction:** `redactedContext` passes through `redactSensitive()` before DB storage so approvers never see API keys/tokens attached to earlier steps.
- **XSS Guard:** Approval titles, descriptions, and comments rendered as escaped text.
- **Rollback Strategy:** Drop `0011` `approvals` collection, disable `approval` node executor and approval scheduler.

## 12. Unit, Integration, API & End-to-End Testing
- **Unit (`vitest`):** Approval timeout branch vs fail_run evaluation, context redaction, approver capability check.
- **Integration (`supertest` + real Mongo RS + Redis + Worker):**
  - **P01 (Concurrency):** Run pauses at `approval` node (`run.status === "waiting"`, `approvals.status === "pending"`). Fire two parallel `POST /decision` requests (`approved` vs `rejected` from two authorized approvers via `Promise.all`) -> **exactly one** succeeds (`200`), the other receives `409` (no double execution of downstream node!).
  - **P01 (Expiry):** Approval with `2s` deadline expires -> worker scheduler marks `expired` and resumes configured `rejected` branch (or fails run).
  - Unauthorized user (`viewer` or unassigned user) attempts `POST /decision` -> `403`.
- **E2E (`playwright`):** User A triggers workflow with `Approval` node before Slack notification -> run pauses `Waiting` -> User B (authorized approver) logs in, sees live notification badge & item on `/w/:slug/approvals`, inspects context, enters comment, clicks `Approve` -> Execution Centre updates live and downstream Slack/notification node completes.

## 13. Postman Testing Instructions
1. Run folder `12 - Approvals`.
2. Trigger workflow containing `approval` node -> verify `GET /runs/:runId` shows `status: "waiting"`.
3. `GET /approvals?status=pending` -> capture `approvalId`.
4. Submit unauthorized token -> assert `403`. Submit authorized approver decision -> assert `200`; poll run to `succeeded`.

## 14. Terminal Commands & Expected Results
```powershell
pnpm db:migrate
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration -- approvals.integration.test.ts
pnpm test:e2e -- tests/e2e/approvals.spec.ts
pnpm exec newman run docs/postman/FlowMate.postman_collection.json -e docs/postman/local.postman_environment.json --folder "12 - Approvals"
```
- **Expected Results:** P01 concurrent decision race test & expiry resume test pass; Playwright multi-user approval E2E succeeds.

## 15. Acceptance Criteria & Completion Checklist
- [ ] `approval` durable wait node releases worker (`waiting`) and persists redacted context.
- [ ] Atomic CAS decision guarantees single winner under concurrent requests (`P01`).
- [ ] Expiry scheduler automatically handles overdue approvals (`P01`).
- [ ] Live notifications & `/w/:slug/approvals` UI follow white-and-emerald canonical design system.
- [ ] Authenticated-only decisions enforced (zero unauthenticated email approval links).
