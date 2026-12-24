# Phase 06 — Visual Workflow Studio & Version Diff UI

## 1. Phase Objectives & Prerequisites
> **v0.1 Product Differentiator Priority:** Keep node `position` coordinates cleanly separated from logical graph config when exporting/diffing so workflow JSON stays **Git-friendly** (clean PR diffs). Prioritize the **side-by-side Version Diff Viewer** (`v1` vs `v2`) before activating new versions.

- **Objective:** Build the interactive Visual Workflow Studio at `/w/:slug/workflows/:id/studio` using React Flow (`@xyflow/react`) inside the shared `AppShell` (collapsible sidebar retaining logo & navigation access), featuring a dynamic Node Palette, interactive DAG canvas with undo/redo/zoom/minimap/edge-insert, schema-driven Node Configuration Inspector (`Configuration`, `Input / Output`, `Advanced` tabs + upstream expression picker), Workflow Settings drawer, debounced autosave with 409 conflict resolution modal, Publish/Activate workflow, and `/w/:slug/workflows/:id/versions` immutable version history & visual/JSON diff viewer.
- **Prerequisites:** Phase 05 (Node registry API `GET W/nodes`, Workflow draft/publish/activate/versions APIs).

## 2. Dependencies on Previous and Upcoming Phases
- **Depends on:** Phase 04 (`AppShell`), Phase 05 (Workflow CRUD & Node Registry).
- **Feeds into:**
  - **Phase 07 & Phase 10:** Studio `"Test Workflow"` button triggers real `POST /test` execution and navigates/opens live Execution preview.
  - **Phase 11:** Studio links to `/simulation` mode.
  - **Phase 13:** Custom nodes automatically appear in Studio's Node Palette; Templates open directly into Studio.

## 3. Technologies & Packages Required
- **Frontend (`apps/web`):** `@xyflow/react` (React Flow v12+), `dagre` or `@dagrejs/dagre` (optional auto-layout helper), `lucide-react`, `react-hook-form`, `zod`, `@tanstack/react-query`.
- **Testing:** `@playwright/test` (drag/drop, edge connection, undo/redo, reload persistence).

## 4. Exact Files & Folders to Create or Modify
- **Create `apps/web/src/features/studio/`:**
  - `studio-shell.tsx` (Studio sub-header: back to `/workflows`, inline editable workflow title, draft/active status badge, `"Last saved ..."` / `"Saving..."` / `"Conflict"` indicator, `Test Workflow`, `Simulate`, `Publish`, `Activate` buttons, Settings & Version History menu)
  - `node-palette.tsx` (left collapsible panel grouped by `Trigger`, `Action`, `Logic`, `Integration` with live search)
  - `workflow-canvas.tsx` (`@xyflow/react` canvas, dot grid, custom `FlowMateNode` cards with `#6366F1` selected/accent border allowed per Blueprint Sec. 3, `+` add-between-nodes edge button, undo/redo history stack, select/pan toggle, fit-view, zoom controls, minimap)
  - `node-inspector.tsx` (right 360px drawer: `Configuration` dynamic fields rendered from Node Registry JSON/Zod schema including validation rules builder & expression picker `{{nodes.<id>.output.*}}`; `Input / Output` schema preview; `Advanced` timeout, retry override, continue-on-error toggle)
  - `workflow-settings-modal.tsx` (workflow timeout, max retries, concurrency cap, error policy)
  - `revision-conflict-dialog.tsx` (409 conflict modal offering `"Reload Latest Draft"` or `"Save as Duplicate Workflow"`)
  - `use-studio-store.ts` (client graph state, undo/redo stack, dirty flag, debounced 1.2s autosave mutation with `expectedRevision`)
- **Create `apps/web/src/features/versions/`:**
  - `version-history-list.tsx`, `graph-diff-viewer.tsx` (highlights added/removed/modified nodes & edges between two versions + Restore as New Draft action)
- **Create `apps/web/src/app/(app)/w/[slug]/workflows/[id]/`:**
  - `studio/page.tsx`
  - `versions/page.tsx`

## 5. Frontend Screens & Component Requirements
- **Studio (`refimages/WorkflowStudio.png` + Blueprint Section 3 & 5):**
  - **AppShell Compliance:** Uses shared `AppShell` with sidebar collapsed by default on Studio (rail with FlowMate logo + quick navigation popover to Dashboard, Workflows, Executions, Templates, Integrations, etc. — never breaking shared shell identity).
  - **Canvas:** Nodes display category icon, title, subtitle, validation warning badge (if config incomplete), and port handles (`source`, `target`, or `true`/`false` for Condition, `approved`/`rejected` for Approval). Only selected nodes use `#6366F1` accent ring; primary actions remain emerald `#059669`.
  - **Inspector:** Dynamically generates form inputs (text, select, key-value rules list like `Validation Rules`, JSON body, credential selector dropdown, upstream expression autocomplete menu) directly from `NodeDefinitionDto`.
  - **Version History (`/w/:slug/workflows/:id/versions`):** Lists `v1`, `v2`... with publisher, timestamp, SHA-256 checksum prefix, active badge, side-by-side node/edge diff viewer, and `"Restore as Draft"` CTA.
  - **States:** Loading skeleton for studio boot, validation error panel listing invalid nodes (clicking focuses node on canvas), 409 conflict modal, read-only mode for `viewer` role.

## 6. Backend Services & Business Logic
- Uses Phase 05 APIs (`GET W/nodes`, `GET W/workflows/:id`, `PUT W/workflows/:id/draft`, `POST /validate`, `/publish`, `/activate`, `GET /versions`, `POST /versions/:version/restore`).
- No new DB collections required in Phase 06; optional enhancement: `GET W/workflows/:id/versions/diff?from=1&to=2` returning structured node/edge diff computed server-side or shared in `packages/engine`.

## 7. Database Schemas, Indexes & Migrations
- No schema changes required in Phase 06 (all persistence uses Phase 05 `workflows` and `workflowVersions` collections).

## 8. API Endpoints with Request & Response Schemas
- Consumes Phase 05 endpoints plus optional helper:
  - `GET /api/v1/workspaces/:wid/workflows/:id/versions/diff?from=1&to=2` -> `200 { data: { addedNodes, removedNodes, modifiedNodes, addedEdges, removedEdges } }`
- Update `docs/openapi.yaml` if `/versions/diff` endpoint is added.

## 9. Authentication & Authorization Requirements
- `viewer`: Studio renders canvas & inspector in strictly read-only mode; Save/Publish/Activate controls disabled/hidden.
- Unsaved changes warning (`beforeunload`) when dirty draft hasn't flushed.

## 10. Real-Time Event Requirements
- None yet (Phase 10 connects live execution node status badges inside Studio test runs if desired, and Execution Centre).

## 11. Error Handling, Security & Rollback Requirements
- **XSS Safety:** Custom node labels and descriptions rendered via React text nodes, never HTML.
- **Autosave Conflict Handling:** If two browser tabs edit the same workflow, tab 2 receives `409 REVISION_CONFLICT` and prompts user via `RevisionConflictDialog` instead of silently overwriting tab 1's graph.
- **Rollback Strategy:** Revert `apps/web/src/features/studio` and `versions` routes; workflow data in DB remains intact.

## 12. Unit, Integration, API & End-to-End Testing
- **Unit (`vitest`):** Undo/redo state reducer, `computeGraphDiff(vA, vB)` helper in `packages/engine`, dynamic schema form field mapper.
- **Integration (`supertest`):** `GET /versions/diff` returns accurate added/removed/modified node diffs.
- **E2E (`playwright`):**
  - Open Studio for new workflow -> add `Webhook` trigger + `Validate` logic node -> connect edge -> configure validation rules in inspector -> wait for `"Saved"` indicator -> reload page -> verify exact nodes, positions, edges, and config persist.
  - Trigger Undo/Redo -> verify node state reverts and reapplies.
  - Open two browser contexts, save in context A, attempt save in context B -> verify 409 Conflict dialog appears.
  - Publish `v1` and Activate -> verify `/versions` lists `v1` Active and diff viewer works after publishing `v2`.

## 13. Postman Testing Instructions
- Run folder `05 - Workflows` plus `GET {{baseUrl}}/workspaces/{{workspaceId}}/workflows/{{workflowId}}/versions/diff?from=1&to=2` if diff endpoint added; verify `200` and deterministic diff keys.

## 14. Terminal Commands & Expected Results
```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm test:e2e -- tests/e2e/studio.spec.ts
pnpm build
```
- **Expected Results:** Studio drag/connect/inspector/autosave/409/publish/diff Playwright tests pass cleanly with zero console errors.

## 15. Acceptance Criteria & Completion Checklist
- [ ] Studio mounts inside shared `AppShell` (collapsible sidebar with preserved FlowMate logo & navigation).
- [ ] Node Palette, React Flow canvas, edge `+` insertion, undo/redo, minimap, zoom, and auto-layout work smoothly.
- [ ] Dynamic Node Inspector renders `Configuration`, `Input / Output`, and `Advanced` tabs from registry schemas.
- [ ] Debounced autosave with `expectedRevision` and `409 Conflict` resolution dialog verified.
- [ ] Version history, diff viewer, and restore-as-draft work end-to-end.

## 16. v0.1 Differentiator Specification (Git-Friendly Export & Version Diff)
### 16.1 Clean Git-Friendly Workflow Export / Import
- **Goal:** Allow developers to store, review, and PR-diff workflows in Git without noisy canvas coordinate changes.
- **Logical Export Format (`GET /api/v1/workspaces/:wid/workflows/:id/export?includeLayout=false`):**
  - Strips `position` (`x`, `y`), `viewport`, `workspaceId`, `ownerId`, and all `credentialRef` IDs (replaced by `{ credentialAlias: string, provider: string }` placeholders).
  - Sorts `nodes` by `id` and `edges` by `source + sourceHandle + target + targetHandle` for deterministic, minimal Git diffs.
- **Import Validation (`POST /api/v1/workspaces/:wid/workflows/import`):**
  - Validates JSON via `workflowGraphSchema` + `GraphValidator` (`422` on invalid DAG/cycle/forbidden expression).
  - Remaps node/edge IDs only when importing into an existing workflow; preserves IDs when creating a new draft so diffs stay stable.
  - Marks credential-requiring nodes as `needsConnection: true` until the user selects a workspace credential.

### 16.2 Deterministic Graph Diff Algorithm (`packages/engine/src/diff.ts`)
- **Function:** `computeGraphDiff(fromGraph: WorkflowGraph, toGraph: WorkflowGraph)` returning:
  - `addedNodes`: nodes present in `toGraph` only
  - `removedNodes`: nodes present in `fromGraph` only
  - `modifiedNodes`: `{ nodeId, label, changedFields: Array<{ path, before, after }> }` comparing **logical fields only** (`type`, `version`, `label`, `config`, `credentialRef`, `timeoutMs`, `maxRetries`) — ignores `position` so moving a box on canvas never shows as a logic change!
  - `addedEdges` / `removedEdges`: keyed by `${source}:${sourceHandle}->${target}:${targetHandle}`.
- **UI Rule on `/w/:slug/workflows/:id/versions`:**
  - Show a side-by-side diff summary badge (`+2 nodes`, `~1 config`, `-0 edges`) above the **Activate** button so users inspect *exact* logic changes before promoting `v2`.

