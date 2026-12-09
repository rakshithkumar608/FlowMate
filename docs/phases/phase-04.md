# Phase 04 — Multi-Tenant Workspaces, Onboarding & Shared AppShell

## 1. Phase Objectives & Prerequisites
- **Objective:** Implement multi-tenant workspace isolation, transactional workspace creation, slug validation, team invitations & basic membership management, notifications & audit event foundations, onboarding wizard (`/onboarding/*`), and the canonical shared `AppShell` (240px white sidebar + 64px top header) used across all authenticated `/w/:slug/*` pages.
- **Prerequisites:** Phase 01, Phase 02, Phase 03 (verified authentication sessions).

## 2. Dependencies on Previous and Upcoming Phases
- **Depends on:** Phase 02 (design tokens/UI kit), Phase 03 (authenticated user sessions).
- **Feeds into:**
  - **Phase 05–15:** Every authenticated workspace screen mounts inside `AppShell` and relies on `resolveWorkspace` + `requireCapability` multi-tenant authorization middleware.

## 3. Technologies & Packages Required
- **Backend:** `mongodb` (ACID transactions for workspace + owner membership creation), `slugify` or strict regex validator (`^[a-z0-9][a-z0-9-]{2,48}[a-z0-9]$`).
- **Frontend:** `cmdk` (global `Ctrl+K` search palette), `lucide-react`, `@tanstack/react-query`.

## 4. Exact Files & Folders to Create or Modify
- **Create/Modify `packages/contracts/`:**
  - `src/workspace.ts` (`WorkspaceDto`, `CreateWorkspaceRequest`, `UpdateWorkspaceSettingsRequest`, `MembershipDto`, `InvitationDto`, `NotificationDto`, `SearchResultDto`)
  - `src/rbac.ts` (`Role`: `owner | admin | editor | viewer`, `Capability`: `workflow:read | workflow:write | workflow:publish | run:read | run:execute | credential:manage | team:manage | billing:manage | approval:decide`, default role-to-capability map)
- **Create `apps/api/src/`:**
  - `repositories/tenant.base.ts` (enforces mandatory `workspaceId: ObjectId` filter on all tenant queries)
  - `repositories/workspace.repo.ts`, `repositories/membership.repo.ts`, `repositories/invitation.repo.ts`, `repositories/notification.repo.ts`, `repositories/audit.repo.ts`
  - `services/workspace.service.ts`, `services/invitation.service.ts`, `services/notification.service.ts`, `services/search.service.ts`
  - `middleware/resolveWorkspace.ts`, `middleware/requireCapability.ts`
  - `controllers/workspace.controller.ts`, `controllers/team.controller.ts`, `controllers/notification.controller.ts`
  - `routes/workspace.routes.ts`
  - `scripts/migrations/0004_tenancy_collections.ts`
- **Create `apps/web/src/`:**
  - `components/layout/app-shell.tsx` (Canonical 240px sidebar + 64px header + responsive mobile drawer + collapsible studio mode)
  - `components/layout/workspace-switcher.tsx`, `components/layout/global-search-modal.tsx`, `components/layout/notifications-popover.tsx`, `components/layout/user-menu.tsx`
  - `features/onboarding/` (`onboarding-stepper.tsx`, `workspace-form.tsx`, `invite-form.tsx`)
  - `app/(app)/onboarding/welcome/page.tsx`, `workspace/page.tsx`, `invite/page.tsx`, `first-workflow/page.tsx`
  - `app/(app)/w/[slug]/layout.tsx` (loads workspace context & renders `AppShell`)
  - `app/(app)/w/[slug]/dashboard/page.tsx` (Phase 04 real zero-state/basic workspace summary; enriched with live charts in Phase 10)
  - `app/(app)/w/[slug]/team/page.tsx` (basic Members & Invitations view; expanded with full RBAC matrix in Phase 14)
  - `app/(app)/w/[slug]/settings/page.tsx` (basic General/Workspace preferences; expanded in Phase 14)
- **Modify `docs/openapi.yaml`** & `docs/postman/FlowMate.postman_collection.json`.

## 5. Frontend Screens & Component Requirements
- **Canonical `AppShell` (resolving refimage conflicts per Blueprint Section 3):**
  - **240px Left Sidebar (`#FFFFFF`, right border `#E2E8F0`):**
    - Top: FlowMate logo (`#059669` square + white connected-node mark) + Workspace Selector dropdown.
    - Navigation groups in **exact fixed order**:
      - `WORKSPACE`: Dashboard (`/w/:slug/dashboard`), Workflows (`/w/:slug/workflows`), Executions (`/w/:slug/executions`), Analytics (`/w/:slug/analytics`), Approvals (`/w/:slug/approvals`).
      - `RESOURCES`: Templates (`/w/:slug/templates`), Integrations (`/w/:slug/integrations`), Custom Nodes (`/w/:slug/custom-nodes`), Credentials (`/w/:slug/credentials`).
      - `MANAGEMENT`: Team (`/w/:slug/team`), Settings (`/w/:slug/settings`), Billing & Usage (`/w/:slug/billing`).
    - Active route highlight ONLY on current route: mint pill `#D1FAE5` + emerald text/icon `#059669`.
    - Bottom: Workspace Usage card (real quota counts from DB, `0 / 100` on free plan) + Upgrade Plan link + current user avatar/email card.
    - Studio mode toggle: collapses sidebar to compact rail while keeping FlowMate logo & navigation popover accessible.
  - **64px Top Header (`#FFFFFF`, bottom border `#E2E8F0`):**
    - Global search input (`Ctrl+K` / `⌘K` opens command palette calling `GET /w/:wid/search?q=`).
    - Notifications bell with real unread count badge & popover (`Mark all read`, click routes to resource).
    - Help link (`/docs` in new tab) & User Profile dropdown (Profile settings, Switch Workspace, Sign Out).
- **Onboarding (`/onboarding/welcome`, `/workspace`, `/invite`, `/first-workflow`):**
  - Progress persisted on user/workspace metadata; `Skip` permitted on invite & first-workflow steps, **not** on workspace creation if user has zero workspaces.
  - Slug availability check with live validation indicator.

## 6. Backend Services & Business Logic
- **`WorkspaceService.createWorkspace(userId, dto)`:** Runs inside MongoDB session/transaction:
  1. Validates unique slug (case-insensitive normalized lowercase, reserved slugs blocked: `admin`, `api`, `auth`, `onboarding`, `docs`, `pricing`, `features`).
  2. Inserts `workspaces` doc (`ownerId: userId`, default settings: `{ timeoutMs: 300000, maxRetries: 3, retryDelayMs: 10000, stopOnFailure: false }`, `timezone: "UTC"`).
  3. Inserts `memberships` doc (`role: "owner"`, `capabilities: ["approver"]`).
  4. Inserts default `free` `subscriptions` linkage (or plan reference) & writes `auditEvents` (`workspace.created`).
- **`InvitationService`:**
  - Invite creates `invitations` record with SHA-256 `tokenHash`, `emailNormalized`, `role`, `expiresAt` (`+7 days`), sends email via `EmailService`.
  - `POST /invitations/accept`: Verifies authenticated user's **verified** `emailNormalized === invitation.emailNormalized`, atomically marks invitation `accepted` (`status: "pending" -> "accepted"`) and inserts `memberships` in a transaction. Wrong email or expired token returns `403`/`410`/`400` cleanly.
- **`TenantMiddleware` (`resolveWorkspace`):**
  - Resolves `:wid` (either ObjectId or slug lookup only on `/workspaces` resolution), verifies active `membership` for `req.user.id`. If user is not a member, returns **`404 NOT_FOUND`** (hiding tenant existence) or `403` per policy—Blueprint Section 9 specifies `404` for missing or hidden tenant resources!
  - Never trusts `workspaceId` or `role` from `req.body`.

## 7. Database Schemas, Indexes & Migrations
- **`workspaces`:** `_id`, `slug` (`string`), `name` (`string`), `ownerId` (`ObjectId`), `timezone` (`string`), `planId` (`ObjectId`), `settings` (`{ defaultTimeoutMs, defaultMaxRetries, defaultRetryDelayMs, autoEnableNewWorkflows, saveExecutionLogs, stopOnWorkflowFailure, timeSavedMinutesPerRun? }`), `onboardingCompletedAt` (`Date | null`), `deletedAt` (`Date | null`), `createdAt`, `updatedAt`.
  - Indexes: `{ slug: 1 }` (`unique: true`), `{ ownerId: 1 }`.
- **`memberships`:** `_id`, `workspaceId` (`ObjectId`), `userId` (`ObjectId`), `role` (`"owner" | "admin" | "editor" | "viewer"`), `capabilities` (`string[]`), `lastActiveAt` (`Date`), `createdAt`, `updatedAt`.
  - Indexes: `{ workspaceId: 1, userId: 1 }` (`unique: true`), `{ userId: 1 }`.
- **`invitations`:** `_id`, `workspaceId` (`ObjectId`), `emailNormalized` (`string`), `role` (`string`), `tokenHash` (`string`), `invitedBy` (`ObjectId`), `status` (`"pending" | "accepted" | "revoked"`), `expiresAt` (`Date`), `createdAt`, `updatedAt`.
  - Indexes: `{ tokenHash: 1 }` (`unique: true`), `{ workspaceId: 1, emailNormalized: 1, status: 1 }`, `{ expiresAt: 1 }` (`expireAfterSeconds: 0`).
- **`notifications`:** `_id`, `workspaceId` (`ObjectId`), `userId` (`ObjectId`), `type` (`string`), `title` (`string`), `body` (`string`), `targetUrl` (`string`), `readAt` (`Date | null`), `createdAt`.
  - Indexes: `{ userId: 1, readAt: 1, createdAt: -1 }`, `{ workspaceId: 1, createdAt: -1 }`.
- **`auditEvents`:** `_id`, `workspaceId` (`ObjectId`), `actorId` (`ObjectId`), `action` (`string`), `targetType` (`string`), `targetId` (`string`), `metadata` (`Record<string, unknown>`, redacted), `createdAt`.
  - Indexes: `{ workspaceId: 1, createdAt: -1 }`.

## 8. API Endpoints with Request & Response Schemas
- `GET /api/v1/workspaces` -> `200 { data: WorkspaceSummaryDto[] }`
- `POST /api/v1/workspaces` -> `{ name, slug, timezone? }` -> `201 { data: WorkspaceDto }`
- `GET /api/v1/workspaces/:wid` -> `200 { data: WorkspaceDto }`
- `PATCH /api/v1/workspaces/:wid/settings` -> `{ name?, slug?, timezone?, settings? }` -> `200 { data: WorkspaceDto }`
- `GET /api/v1/workspaces/:wid/search?q=` -> `200 { data: { workflows: [], executions: [], templates: [] } }` (scoped strictly to `:wid`)
- `GET /api/v1/workspaces/:wid/members` -> `200 { data: MembershipDto[] }`
- `PATCH /api/v1/workspaces/:wid/members/:id` -> `{ role?, capabilities? }` -> `200`
- `DELETE /api/v1/workspaces/:wid/members/:id` -> `204` (blocks last owner removal -> `409`)
- `GET/POST /api/v1/workspaces/:wid/invitations` -> `POST { email, role }` -> `201`
- `POST /api/v1/workspaces/:wid/invitations/:id/resend` -> `200`
- `DELETE /api/v1/workspaces/:wid/invitations/:id` -> `204`
- `POST /api/v1/invitations/accept` -> `{ token }` -> `200 { data: { workspaceSlug, role } }`
- `GET /api/v1/workspaces/:wid/notifications` -> `200`
- `PATCH /api/v1/workspaces/:wid/notifications/:id` -> `{ read: true }` -> `200`
- `POST /api/v1/workspaces/:wid/notifications/read-all` -> `200`

## 9. Authentication & Authorization Requirements
- Every `/workspaces/:wid/*` endpoint passes through `authenticate` -> `resolveWorkspace` -> `requireCapability(...)`.
- Cross-tenant check: User A requesting Workspace B's `:wid` receives `404 WORKSPACE_NOT_FOUND` (never leaks existence).
- `viewer` role cannot mutate settings, invite members, or create/publish workflows (`403 FORBIDDEN`).
- Last owner cannot be demoted or removed (`409 LAST_OWNER_REQUIRED`).

## 10. Real-Time Event Requirements
- Notifications polling initially; live `notification.created` Socket.IO push wired in Phase 10/12.

## 11. Error Handling, Security & Rollback Requirements
- **IDOR Prevention:** Repository base class throws if `workspaceId` is omitted on any tenant collection method.
- **XSS Prevention:** Workspace names, member names, and search highlights rendered via React text escaping only.
- **Rollback Strategy:** Drop `0004` collections/indexes and restore pre-workspace routes.

## 12. Unit, Integration, API & End-to-End Testing
- **Unit (`vitest`):** Slug validation, RBAC capability matrix checks, `TenantRepository` guard tests.
- **Integration (`supertest` + Mongo RS):**
  - **A03:** Invitation with wrong email -> `403`; expired token -> `400/410`; valid accept -> creates membership once, second accept -> `409/400`.
  - **A04:** Viewer attempts `PATCH /settings` or `POST /invitations` -> `403`; User A accesses Workspace B ID -> `404`; last owner removal -> `409`.
- **E2E (`playwright`):** Login -> `/onboarding/welcome` -> create workspace -> verify `AppShell` 240px sidebar order (12 items across 3 groups, emerald active state) -> invite member -> verify cross-workspace switcher & empty dashboard zero-counts -> visual snapshot of shared sidebar.

## 13. Postman Testing Instructions
1. Run folder `04 - Tenancy & Workspaces`.
2. Create workspace (`POST /workspaces`), capture `workspaceId`.
3. Invite second test user (`POST /workspaces/:wid/invitations`).
4. Authenticate as User B (wrong email) -> assert accept returns `403`. Authenticate as invited email -> accept (`200`).
5. Authenticate as unrelated User C -> `GET /workspaces/{{workspaceId}}` -> assert `404`.

## 14. Terminal Commands & Expected Results
```powershell
pnpm db:migrate
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration -- tenancy.integration.test.ts
pnpm test:e2e -- tests/e2e/tenancy.spec.ts
pnpm exec newman run docs/postman/FlowMate.postman_collection.json -e docs/postman/local.postman_environment.json --folder "04 - Tenancy & Workspaces"
```
- **Expected Results:** A03 & A04 pass; cross-tenant isolation verified; `AppShell` visual regression baseline passes.

## 15. Acceptance Criteria & Completion Checklist
- [ ] Transactional workspace creation + owner membership + default settings works reliably.
- [ ] Invitations enforce hashed token, expiry, and verified email binding.
- [ ] Shared `AppShell` enforces the exact 12-item canonical sidebar order and white-and-emerald theme across all `/w/:slug/*` pages.
- [ ] Onboarding flow persists progress and enforces workspace creation.
- [ ] A03 & A04 integration, Postman, and Playwright tests pass.
