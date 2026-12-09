# Phase 05 — Node Registry, Graph Contract & Workflow Persistence

## 1. Phase Objectives & Prerequisites
- **Objective:** Build the deterministic workflow domain model: the versioned Node Registry (`packages/nodes`), DAG graph validator using Kahn's topological sort (`packages/engine`), safe restricted expression mapper (`{{nodes.<id>.output.<path>}}` without `eval`), workflow CRUD with optimistic draft revision concurrency (`409 Conflict`), immutable version publishing (`workflowVersions` with checksum), atomic activation/pausing/archiving/duplication, and the `/w/:slug/workflows` management screen.
- **Prerequisites:** Phase 04 (multi-tenant workspace resolution, RBAC `workflow:read|write|publish`, `AppShell`).

## 2. Dependencies on Previous and Upcoming Phases
- **Depends on:** Phase 04.
- **Feeds into:**
  - **Phase 06** (Visual Studio reads `GET W/nodes` registry and saves via `PUT W/workflows/:id/draft`, `/publish`, `/activate`).
  - **Phase 07** (Runtime engine executes immutable `workflowVersions` validated by `packages/engine`).
  - **Phase 13** (Custom nodes extend the workspace node registry dynamically).

## 3. Technologies & Packages Required
- **Shared (`packages/engine`, `packages/nodes`, `packages/contracts`):** `zod`, `zod-to-json-schema` (for dynamic inspector schemas), Node `crypto` (SHA-256 version checksum).
- **Frontend (`apps/web`):** `@tanstack/react-table` or structured table component, `@tanstack/react-query`.

## 4. Exact Files & Folders to Create or Modify
- **Create `packages/contracts/src/`:**
  - `workflow.ts` (`WorkflowDto`, `WorkflowGraph`, `WorkflowNode`, `WorkflowEdge`, `WorkflowSettings`, `WorkflowVersionDto`, `DraftSaveRequest`, `PublishWorkflowRequest`, `ActivateWorkflowRequest`)
  - `node.ts` (`NodeDefinitionDto`, `NodePortDto`, `SideEffectClass`: `"none" | "idempotent" | "non_idempotent"`)
- **Create `packages/nodes/src/`:**
  - `types.ts` (`NodeAdapter` interface: `validate(config)`, `testConnection?(secret)`, `execute(ctx, input)`, `reconcile?(effectKey)`, `redact(output)`)
  - `registry.ts` (built-in node definitions: triggers `manual`, `webhook`, `schedule`; logic `validate`, `transform`, `condition`, `delay`, `foreach`, `join`; actions `http`, `mongodb`, `gmail`, `slack`, `github`, `google_sheets`, `notion`, `discord`; wait `approval`)
- **Create `packages/engine/src/`:**
  - `validator.ts` (Kahn's topological sort cycle detection, unique IDs, valid ports, reachability from trigger, single-trigger check, bounded `foreach` subgraph validation, required config & credential ref validation)
  - `expression.ts` (AST/tokenizer for `{{trigger.body.email}}` and `{{nodes.<nodeId>.output.<field>}}`, explicitly rejects `__proto__`, `constructor`, `prototype`, function calls, or arbitrary JS)
- **Create `apps/api/src/`:**
  - `repositories/workflow.repo.ts`, `repositories/workflowVersion.repo.ts`, `repositories/trigger.repo.ts`
  - `services/workflow.service.ts`
  - `controllers/workflow.controller.ts`, `controllers/node.controller.ts`
  - `routes/workflow.routes.ts`
  - `scripts/migrations/0005_workflow_collections.ts`
- **Create `apps/web/src/`:**
  - `features/workflows/` (`workflows-list.tsx`, `workflow-kpi-cards.tsx`, `create-workflow-dialog.tsx`, `workflow-actions-menu.tsx`)
  - `app/(app)/w/[slug]/workflows/page.tsx`
- **Modify `docs/openapi.yaml`** & `docs/postman/FlowMate.postman_collection.json`.

## 5. Frontend Screens & Component Requirements
- **`/w/:slug/workflows` (`refimages/workflows.png`):**
  - Header: `"Workflows"` + `"+ Create Workflow"` emerald CTA (hidden/disabled for `viewer` role).
  - 4 real KPI cards: `Total Workflows`, `Active Workflows`, `Success Rate`, `Failed Runs` (real DB counts, zero on empty workspace).
  - Status tabs: `All Workflows`, `Active`, `Drafts`, `Paused`, `Archived` with real counts.
  - Filters: Search by name/description, Trigger filter (`All Triggers`, `Manual`, `Webhook`, `Schedule`), Status filter, Sort (`Last Updated`, `Name`, `Created`), Table/Grid view toggle, server cursor/page pagination.
  - Row actions: `Open Studio`, `Duplicate`, `Activate / Pause`, `Archive`, `Delete` (draft/archived only with confirmation dialog).
  - Create Workflow Dialog: Name (required), Description, optional initial trigger choice -> creates draft and navigates to `/w/:slug/workflows/:id/studio`.
  - States: Loading table skeleton, empty state (`"Create your first workflow"`), permission-restricted view for `viewer`.

## 6. Backend Services & Business Logic
- **`GraphValidator` (`packages/engine/src/validator.ts`):**
  - Verifies `nodes.length >= 1`, exactly 1 trigger node initially, unique `node.id` and `edge.id`, valid `source`/`target` and `sourceHandle`/`targetHandle` (`condition` has `true`/`false` ports; `foreach` has `loop_body`/`done` ports; `approval` has `approved`/`rejected` ports).
  - Runs Kahn's algorithm on non-loop edges to detect cycles -> returns structured `422` error listing cycle node IDs.
  - Verifies every node is reachable from the trigger node; validates each node `config` against its `NodeDefinition.configSchema`; checks expression references `{{nodes.<id>...}}` only reference **upstream ancestors** of the current node and forbids prototype pollution keys.
- **`WorkflowService`:**
  - `saveDraft(wid, workflowId, expectedRevision, graph)`: Conditional atomic update `findOneAndUpdate({ _id, workspaceId, revision: expectedRevision }, { $set: { draftGraph, updatedAt }, $inc: { revision: 1 } })`. Returns `409 REVISION_CONFLICT` with current server revision if stale.
  - `publish(wid, workflowId, expectedRevision, actorId)`: Validates graph strictly via `GraphValidator` (`422` on failure, **no version created**). Computes SHA-256 checksum, increments version number (`v1`, `v2`, ...), inserts immutable `workflowVersions` doc in a transaction.
  - `activate(wid, workflowId, versionId, actorId)`: Inside transaction, verifies `versionId` belongs to `workflowId`, sets `lifecycle: "active"` and `activeVersionId: versionId`, upserts/enables `triggers` record (webhook/schedule metadata), writes `auditEvents`.
  - `pause(wid, workflowId, actorId)`: Sets `lifecycle: "paused"` and disables `triggers` (`enabled: false`). Existing running executions are **not** cancelled.
  - `restoreVersion(wid, workflowId, version)`: Copies `workflowVersions.graph` into `draftGraph` incrementing `revision`.

## 7. Database Schemas, Indexes & Migrations
- **`workflows`:** `_id`, `workspaceId` (`ObjectId`), `name` (`string`), `description` (`string`), `lifecycle` (`"draft" | "active" | "paused" | "archived"`), `draftGraph` (`WorkflowGraph`), `revision` (`int`, default `0`), `activeVersionId` (`ObjectId | null`), `latestVersion` (`int`, default `0`), `ownerId` (`ObjectId`), `lastRunAt` (`Date | null`), `createdAt`, `updatedAt`.
  - Indexes: `{ workspaceId: 1, lifecycle: 1, updatedAt: -1 }`, `{ workspaceId: 1, name: 1 }`.
- **`workflowVersions`:** `_id`, `workspaceId` (`ObjectId`), `workflowId` (`ObjectId`), `version` (`int`), `graph` (`WorkflowGraph`), `checksum` (`string`), `publisherId` (`ObjectId`), `createdAt`.
  - Indexes: `{ workflowId: 1, version: 1 }` (`unique: true`), `{ workspaceId: 1, workflowId: 1 }`.
- **`triggers`:** `_id`, `workspaceId` (`ObjectId`), `workflowId` (`ObjectId`), `versionId` (`ObjectId`), `type` (`"manual" | "webhook" | "schedule"`), `enabled` (`boolean`), `publicId` (`string | null`), `secretRef` (`string | null`), `schedule` (`{ cron, timezone, missedRunPolicy } | null`), `nextFireAt` (`Date | null`), `createdAt`, `updatedAt`.
  - Indexes: `{ enabled: 1, type: 1, nextFireAt: 1 }`, `{ publicId: 1 }` (`unique: true, sparse: true`), `{ workspaceId: 1, workflowId: 1 }`.

## 8. API Endpoints with Request & Response Schemas
- `GET /api/v1/workspaces/:wid/nodes` -> `200 { data: NodeDefinitionDto[] }`
- `GET /api/v1/workspaces/:wid/nodes/:type` -> `200 { data: NodeDefinitionDto }`
- `GET /api/v1/workspaces/:wid/workflows?status&trigger&q&sort&cursor&limit` -> `200 { data: WorkflowSummaryDto[], meta: { nextCursor, counts } }`
- `POST /api/v1/workspaces/:wid/workflows` -> `{ name, description? }` -> `201 { data: WorkflowDto }` (`revision: 0, lifecycle: "draft"`)
- `GET /api/v1/workspaces/:wid/workflows/:id` -> `200 { data: WorkflowDto }`
- `PATCH /api/v1/workspaces/:wid/workflows/:id` -> `{ name?, description? }` -> `200`
- `DELETE /api/v1/workspaces/:wid/workflows/:id` -> `204` (blocked if active -> `409`)
- `PUT /api/v1/workspaces/:wid/workflows/:id/draft` -> `{ expectedRevision, graph }` -> `200 { data: { revision } }` or `409`
- `POST /api/v1/workspaces/:wid/workflows/:id/validate` -> `{ graph? }` -> `200 { data: { valid: true, warnings: [] } }` or `422 { error: { details: ValidationIssue[] } }`
- `POST /api/v1/workspaces/:wid/workflows/:id/publish` -> `{ expectedRevision }` -> `201 { data: WorkflowVersionDto }`
- `POST /api/v1/workspaces/:wid/workflows/:id/activate` -> `{ versionId }` -> `200 { data: WorkflowDto }`
- `POST /api/v1/workspaces/:wid/workflows/:id/pause` -> `200 { data: WorkflowDto }`
- `POST /api/v1/workspaces/:wid/workflows/:id/duplicate` -> `201 { data: WorkflowDto }`
- `POST /api/v1/workspaces/:wid/workflows/:id/archive` -> `200 { data: WorkflowDto }`
- `GET /api/v1/workspaces/:wid/workflows/:id/versions` -> `200 { data: WorkflowVersionDto[] }`
- `GET /api/v1/workspaces/:wid/workflows/:id/versions/:version` -> `200 { data: WorkflowVersionDto }`
- `POST /api/v1/workspaces/:wid/workflows/:id/versions/:version/restore` -> `200 { data: WorkflowDto }`

## 9. Authentication & Authorization Requirements
- `viewer`: `GET` workflows/versions/nodes only. Attempting `POST`/`PUT`/`PATCH`/`DELETE` returns `403`.
- `editor`, `admin`, `owner`: create/edit/publish/activate/pause/archive workflows within workspace.
- Cross-tenant `workflowId` returns `404`.

## 10. Real-Time Event Requirements
- None yet (workflow list refreshes via TanStack Query invalidation).

## 11. Error Handling, Security & Rollback Requirements
- **Expression Safety:** Parser rejects `{{__proto__}}`, `{{constructor}}`, JS expressions (`1+1`, `process.env`).
- **Graph Limits:** Cap max nodes per graph (`100`) and max edges (`200`) to prevent validation DoS.
- **Rollback Strategy:** Drop `0005` collections and revert workflow routes.

## 12. Unit, Integration, API & End-to-End Testing
- **Unit (`vitest`):** Kahn cycle detection (acyclic vs 2-node/3-node cycles), unreachable nodes, invalid condition ports, upstream vs downstream expression validation, prototype key rejection.
- **Integration (`supertest` + Mongo RS):**
  - **W01:** Create draft (`revision: 0`) -> `PUT /draft` (`expectedRevision: 0` -> `revision: 1`) -> stale `PUT /draft` (`expectedRevision: 0` -> `409`).
  - **W02:** Publish cyclic graph / missing required node config / invalid port -> `422`, assert `workflowVersions` count remains `0`.
  - **W03:** Publish valid graph -> `version: 1` created; activate `version: 1`; edit draft -> `version: 1` remains immutable.
  - **W04:** Pause active workflow -> `triggers.enabled === false`.
- **E2E (`playwright`):** Open `/w/:slug/workflows`, create `"Client Enquiry Automation"`, verify table pagination/filters/tabs, duplicate and archive a workflow.

## 13. Postman Testing Instructions
1. Run folder `05 - Workflows`.
2. `POST /workflows` -> capture `workflowId`.
3. `PUT /workflows/:id/draft` with `expectedRevision: 0` -> assert `200`, `revision: 1`. Repeat with `expectedRevision: 0` -> assert `409`.
4. `PUT` invalid cyclic graph -> `POST /publish` -> assert `422`.
5. `PUT` valid graph -> `POST /publish` -> assert `201`, capture `versionId` -> `POST /activate` -> assert `200`.

## 14. Terminal Commands & Expected Results
```powershell
pnpm db:migrate
pnpm lint
pnpm typecheck
pnpm test -- packages/engine
pnpm test:integration -- workflows.integration.test.ts
pnpm test:e2e -- tests/e2e/workflows.spec.ts
pnpm exec newman run docs/postman/FlowMate.postman_collection.json -e docs/postman/local.postman_environment.json --folder "05 - Workflows"
```
- **Expected Results:** All W01–W04 tests pass; Kahn DAG & expression parser unit tests pass; workflows management UI E2E passes.

## 15. Acceptance Criteria & Completion Checklist
- [ ] Node registry covers all blueprint trigger/logic/action/approval metadata and schemas.
- [ ] Kahn cycle detection & restricted expression validation block unsafe/invalid graphs (`422`).
- [ ] Optimistic draft revision concurrency (`409`) and immutable `workflowVersions` work atomically.
- [ ] `/w/:slug/workflows` implements real filters, tabs, pagination, creation, duplication, and archiving.
- [ ] W01–W04 tests pass across Vitest, Supertest, Newman, and Playwright.
