# Phase 13 — Templates Marketplace & Declarative Custom Nodes

## 1. Phase Objectives & Prerequisites
- **Objective:** Implement curated & workspace workflow Templates (`/w/:slug/templates`, `/w/:slug/templates/:id`) with strict graph sanitization (stripping all `credentialRef`, webhook URLs, and personal data) and credential-prompting import into independent drafts, plus **Declarative Custom Nodes** (`/w/:slug/custom-nodes`, `/custom-nodes/new`, `/custom-nodes/:id/edit`) supporting schema-validated HTTP/mapping definitions, outbound host allowlists (SSRF-enforced), fixture testing, and immutable version publishing into the workspace Studio palette—with **zero arbitrary JS `eval`/`vm` execution**.
- **Prerequisites:** Phase 06 (Studio), Phase 08 (SSRF-safe HTTP adapter & Credentials).

## 2. Dependencies on Previous and Upcoming Phases
- **Depends on:** Phase 06, Phase 08.
- **Feeds into:**
  - **Phase 14:** Auditing template publish/import and custom node publishing; RBAC enforcement (`admin`/`owner` for custom node publishing).
  - **Phase 15:** Section 15 End-to-End Live Demonstration includes importing a template and testing a custom HTTP node.

## 3. Technologies & Packages Required
- **Backend:** `zod` (meta-schema validating user-defined JSON Schema / config fields), `ssrf-guard` (Phase 08), `handlebars`-free safe `{{...}}` template interpolator (Phase 07 `mapping.ts`).
- **Frontend:** `@xyflow/react` (read-only template graph preview), JSON schema field builder UI, fixture test runner panel.

## 4. Exact Files & Folders to Create or Modify
- **Create/Modify `packages/contracts/src/`:**
  - `template.ts` (`TemplateDto`, `CreateTemplateRequest`, `ImportTemplateResponse`)
  - `customNode.ts` (`CustomNodeDto`, `CustomNodeVersionDto`, `DeclarativeExecutorSpec`: `{ method, urlTemplate, allowedHosts, headersTemplate, queryTemplate, bodyTemplate, responseMapping, timeoutMs }`)
- **Create `packages/engine/src/`:**
  - `template-sanitizer.ts` (strips `credentialRef`, `webhookSecret`, `publicId`, email addresses/personal constants, remaps node & edge IDs deterministically on import)
  - `custom-node-validator.ts` (validates declarative HTTP spec, rejects wildcard `*` or private IP/metadata hosts in `allowedHosts`, validates safe `{{input.*}}` / `{{credential.*}}` mappings, blocks arbitrary JS code fields)
- **Create `apps/api/src/`:**
  - `repositories/template.repo.ts`, `repositories/favorite.repo.ts`, `repositories/customNode.repo.ts`, `repositories/customNodeVersion.repo.ts`
  - `services/template.service.ts`, `services/customNode.service.ts`
  - `controllers/template.controller.ts`, `controllers/customNode.controller.ts`
  - `routes/template.routes.ts`, `routes/customNode.routes.ts`
  - `scripts/migrations/0012_templates_custom_nodes.ts` (includes curated starter templates matching actual initial integrations, e.g., Client Enquiry Automation, GitHub Issue to Slack, Scheduled MongoDB Report)
- **Modify `apps/worker/` & `packages/nodes/`:**
  - Dynamic custom-node executor wrapper loading pinned `customNodeVersion` spec and executing through Phase 08 `ssrf-guard` + `allowedHosts` check.
- **Create `apps/web/src/`:**
  - `features/templates/` (`templates-marketplace.tsx`, `template-detail-preview.tsx`, `publish-template-dialog.tsx`)
  - `features/custom-nodes/` (`custom-nodes-list.tsx`, `custom-node-editor.tsx`, `custom-node-fixture-tester.tsx`)
  - `app/(app)/w/[slug]/templates/page.tsx`, `app/(app)/w/[slug]/templates/[id]/page.tsx`
  - `app/(app)/w/[slug]/custom-nodes/page.tsx`, `new/page.tsx`, `[id]/edit/page.tsx`
- **Modify `docs/openapi.yaml`** & `docs/postman/FlowMate.postman_collection.json`.

## 5. Frontend Screens & Component Requirements
- **`/w/:slug/templates` (`refimages/Templates.png` + canonical emerald design system):**
  - **Design Override:** Use **emerald `#059669`** primary buttons & active tabs (not blue `#2563EB`). No fabricated `"12.4K uses"` or `"128 templates"` counts; show real DB template counts & import counts.
  - Tabs: `Marketplace` (curated FlowMate templates), `My Templates` (workspace private templates), `Published by Me`, `Favorites`.
  - Sidebar categories & use-case filters + Search + Sort.
  - **`/w/:slug/templates/:id`:** Read-only React Flow graph preview, Required Integrations list (showing which are already connected vs. need connection in this workspace), `"Use Template"` CTA -> imports sanitized draft and prompts user to bind credentials in Studio.
- **`/w/:slug/custom-nodes` (`refimages/CustomNodes.png` + canonical emerald design system):**
  - **Design Override:** Emerald primary buttons. **Do NOT** show `"using JavaScript"` data transformer card from `CustomNodes.png`; all custom nodes in v1 are declarative HTTP/mapping specs!
  - 4 real KPI cards: `Total Nodes`, `Active Nodes`, `Drafts`, `Total Executions`.
  - Tabs: `My Nodes`, `Workspace Shared` (no public unmoderated marketplace in v1).
  - **`/custom-nodes/new` & `/:id/edit`:** Declarative form — Name, Category (`Action`), Description, Allowed Hosts (`api.example.com`), Config/Input Schema fields builder, HTTP Method/URL/Headers/Body mapping (`{{input.field}}`), Response Output mapping, **Test with Fixtures** panel (`POST /test`), and `"Publish Immutable Version"` CTA.

## 6. Backend Services & Business Logic
- **Template Sanitization & Import (`I04`):**
  - On `POST W/templates` (create template from workflow): passes graph through `sanitizeTemplateGraph()`, stripping every `credentialRef`, `secretRef`, webhook URL, and PII; extracts `requiredProviders` array.
  - On `POST W/templates/:id/import`: clones sanitized graph with freshly generated node/edge IDs, creates a new `draft` workflow in target workspace, and returns `{ workflowId, missingProviders }` so UI guides user to connect required credentials.
  - Public publishing (`POST /publish`) gated to curated/moderated flags (private workspace templates active by default).
- **Custom Node Security & Execution (`I05`):**
  - `allowedHosts` must be explicit hostnames (no `*`, no IP literals, no localhost/RFC1918).
  - At runtime (and `POST /custom-nodes/:id/test`), target URL host is checked against `allowedHosts` **and** `ssrf-guard`.
  - Immutable `customNodeVersions` pinned inside `workflowVersions` just like built-in nodes!

## 7. Database Schemas, Indexes & Migrations
- **`templates`:** `_id`, `workspaceId` (`ObjectId | null` for system curated), `visibility` (`"curated" | "workspace"`), `name`, `description`, `category`, `tags`, `requiredProviders` (`string[]`), `graph` (sanitized), `authorId`, `authorName`, `version`, `importCount` (`int`), `createdAt`, `updatedAt`.
  - Indexes: `{ visibility: 1, category: 1, updatedAt: -1 }`, `{ workspaceId: 1, updatedAt: -1 }`.
- **`favorites`:** `_id`, `userId`, `workspaceId`, `templateId`, `createdAt`.
  - Indexes: `{ userId: 1, templateId: 1 }` (`unique: true`).
- **`customNodes`:** `_id`, `workspaceId`, `name`, `slug`, `type` (`"action"`), `description`, `status` (`"draft" | "published" | "archived"`), `draftSpec`, `latestVersion` (`int`), `executionCount` (`int`), `createdBy`, `createdAt`, `updatedAt`.
  - Indexes: `{ workspaceId: 1, name: 1 }` (`unique: true`).
- **`customNodeVersions`:** `_id`, `workspaceId`, `customNodeId`, `version` (`int`), `spec` (immutable `DeclarativeExecutorSpec` + schemas), `publisherId`, `createdAt`.
  - Indexes: `{ customNodeId: 1, version: 1 }` (`unique: true`).

## 8. API Endpoints with Request & Response Schemas
- `GET /api/v1/templates` (public curated list) -> `200 { data: TemplateDto[] }`.
- `GET/POST /api/v1/workspaces/:wid/templates` -> `201 { data: TemplateDto }`.
- `GET/PATCH/DELETE /api/v1/workspaces/:wid/templates/:id`.
- `POST /api/v1/workspaces/:wid/templates/:id/import` -> `201 { data: { workflowId, missingProviders } }`.
- `POST /api/v1/workspaces/:wid/templates/:id/publish` -> `200`.
- `POST/DELETE /api/v1/workspaces/:wid/templates/:id/favorite` -> `200` / `204`.
- `GET/POST /api/v1/workspaces/:wid/custom-nodes` -> `201 { data: CustomNodeDto }`.
- `GET/PATCH/DELETE /api/v1/workspaces/:wid/custom-nodes/:id`.
- `POST /api/v1/workspaces/:wid/custom-nodes/:id/test` -> `{ fixtureInput }` -> `200 { data: { ok, mappedRequest, response? } }`.
- `POST /api/v1/workspaces/:wid/custom-nodes/:id/publish` -> `201 { data: CustomNodeVersionDto }`.
- `GET /api/v1/workspaces/:wid/custom-nodes/:id/versions` -> `200 { data: CustomNodeVersionDto[] }`.

## 9. Authentication & Authorization Requirements
- `viewer` can browse templates & custom nodes, cannot publish or import (`403`).
- `editor` can import templates & draft custom nodes; `admin`/`owner` required to publish workspace custom nodes (permission review gate).
- Cross-tenant private templates & custom nodes return `404`.

## 10. Real-Time Event Requirements
- Custom nodes executed inside workflows emit standard `node.*` events; `customNodes.executionCount` increments cleanly.

## 11. Error Handling, Security & Rollback Requirements
- **Zero `eval` / `vm`:** Reject any payload containing code-execution fields (`422`).
- **Template Secret Leak Prevention (`I04`):** Automated test asserts `JSON.stringify(template).match(/credentialRef|sk-|xoxb-|ghp_/)` is always null.
- **Rollback Strategy:** Drop `0012` collections and remove template/custom-node routes.

## 12. Unit, Integration, API & End-to-End Testing
- **Unit (`vitest`):** `template-sanitizer` strips credentials & remaps IDs; `custom-node-validator` rejects wildcard/private `allowedHosts` and invalid schemas.
- **Integration (`supertest` + Mongo RS):**
  - **I04:** Create workflow with `credentialRef` -> save as template -> verify `credentialRef` stripped -> import into second workspace -> creates independent draft & reports missing providers.
  - **I05:** Create custom node with `allowedHosts: ["127.0.0.1"]` or `["*"]` or invalid schema -> rejected `422`; valid custom node -> `/test` succeeds against allowed test endpoint -> `/publish` creates immutable `v1` and appears in `GET W/nodes`.
- **E2E (`playwright`):** Browse `/templates`, favorite a template, import into draft -> open `/custom-nodes/new`, build declarative HTTP node, test with fixture, publish `v1`, and add it in Studio Node Palette.

## 13. Postman Testing Instructions
1. Run folder `13 - Templates & Custom Nodes`.
2. `POST /templates` -> inspect JSON response confirming no `credentialRef` -> `POST /templates/:id/import` -> verify new `workflowId` returned.
3. `POST /custom-nodes` with invalid host (`169.254.169.254`) -> assert `422`; create valid node -> `POST /test` -> `POST /publish` -> assert `201`.

## 14. Terminal Commands & Expected Results
```powershell
pnpm db:migrate
pnpm lint
pnpm typecheck
pnpm test -- packages/engine
pnpm test:integration -- templates-custom-nodes.integration.test.ts
pnpm test:e2e -- tests/e2e/templates-custom-nodes.spec.ts
pnpm exec newman run docs/postman/FlowMate.postman_collection.json -e docs/postman/local.postman_environment.json --folder "13 - Templates & Custom Nodes"
```
- **Expected Results:** I04 & I05 pass; custom nodes execute safely in Studio & Worker; zero secrets in templates.

## 15. Acceptance Criteria & Completion Checklist
- [ ] Templates strip all credentials/secrets and import as clean independent drafts (`I04`).
- [ ] Curated starter templates cover real implemented integrations.
- [ ] Declarative Custom Nodes validate schemas & `allowedHosts`, pass fixture testing, and publish immutable versions (`I05`).
- [ ] Zero arbitrary JS execution in API or Worker.
