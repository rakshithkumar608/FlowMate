# Phase 14 — Enterprise Security Hardening, MFA, RBAC, Audit Logs & Data Governance

## 1. Phase Objectives & Prerequisites
- **Objective:** Harden multi-tenant governance, identity, and lifecycle controls across Team & Settings: TOTP Multi-Factor Authentication (`MFA`) with hashed one-time recovery codes, full granular RBAC & `approver` capability matrix enforcement, Ownership Transfer (`POST W/ownership/transfer`), comprehensive Audit Log viewer inside Settings (`GET W/audit`), all 9 Settings tabs (General, Workspace, Notifications, Security, API Keys, Integrations, Billing link, Data & Privacy, Appearance), redacted workspace data export (`POST W/export`), and owner-reauthenticated Workspace Deletion (`DELETE W`).
- **Prerequisites:** Phase 04 (Team/Settings basics), Phase 12 (Approvals capability), Phase 13 (Templates/Custom Nodes).

## 2. Dependencies on Previous and Upcoming Phases
- **Depends on:** Phase 04, Phase 12, Phase 13.
- **Feeds into:**
  - **Phase 15:** Billing & Production Release gates rely on MFA for admins, full audit trail, security penetration suite (`S01`), and compliant data export/deletion workflows.

## 3. Technologies & Packages Required
- **Backend:** `otplib` or `@noble/hashes` + standard RFC 6238 TOTP generator/verifier, `qrcode` (SVG/DataURL QR code for authenticator app setup), `archiver` or JSON bundle stream (redacted export), `zod` strict object/ID validation (blocking Mongo `$` operator keys globally).
- **Frontend:** `lucide-react`, `@tanstack/react-query`, `react-hook-form`.

## 4. Exact Files & Folders to Create or Modify
- **Modify `packages/contracts/src/`:**
  - `auth.ts` (`MfaSetupResponse`, `MfaConfirmRequest`, `MfaChallengeRequest`)
  - `governance.ts` (`AuditEventDto`, `WorkspaceExportDto`, `DeleteWorkspaceRequest`, `TransferOwnershipRequest`)
- **Modify `apps/api/src/`:**
  - `middleware/sanitizeMongo.ts` (rejects keys starting with `$` or containing `.` in user-supplied query/body filters where Mongo queries are built; validates all `:id` params via `ObjectId.isValid`)
  - `services/mfa.service.ts` (generates encrypted TOTP secret via `KmsService`, generates 10 random recovery codes stored as Argon2id/SHA-256 hashes, enforces TOTP challenge step during login when `mfaEnabled === true`)
  - `services/governance.service.ts` (`exportWorkspaceData` — collects workflows, versions, redacted runs/logs/approvals/audit/masked credential metadata, guarantees **zero** secrets/tokens; `deleteWorkspace` — requires fresh password/MFA reauthentication + typed workspace slug confirmation, atomically pauses triggers, cancels queued/waiting runs, revokes credentials/API keys, marks workspace `deletedAt`, enqueues async object-storage/DB purge job)
  - `controllers/audit.controller.ts` & `routes/governance.routes.ts`
  - `scripts/migrations/0013_mfa_and_governance.ts`
- **Modify `apps/web/src/`:**
  - `features/team/` (`team-page.tsx` — Members tab with real `lastActiveAt` from persisted activity, **no** fake Online/Away/Offline dots; Invitations tab; Roles & Permissions interactive matrix tab; Ownership Transfer dialog)
  - `features/settings/` (`settings-layout.tsx` with all 9 left sub-nav tabs matching `settings.png`: `General`, `Workspace`, `Notifications`, `Security` [Password + TOTP MFA QR setup + Recovery Codes + Active Sessions], `API Keys`, `Integrations`, `Billing`, `Data & Privacy` [Export Data + Delete Workspace Danger Zone with reauth modal], `Appearance`, plus `Audit Log` sub-section inside Security/Workspace)
  - Update `app/(app)/w/[slug]/team/page.tsx` & `app/(app)/w/[slug]/settings/page.tsx`.
- **Modify `docs/openapi.yaml`** & `docs/postman/FlowMate.postman_collection.json`.

## 5. Frontend Screens & Component Requirements
- **`/w/:slug/team` (`refimages/Team.png` + canonical rules):**
  - **Design Override:** Emerald `#059669` primary CTA & active tab underline (not blue). **Remove** fabricated `Online / Away / Offline` status pills; display real `Last Active` timestamp (`"2 hours ago"`, `"Never"`), Role selector (`Owner`, `Admin`, `Editor`, `Viewer`), and separate `Approver` capability toggle.
  - 4 real KPI cards: `Total Members`, `Active Members` (accepted), `Pending Invites`, `Team Seats` (`used / plan.maxMembers`).
- **`/w/:slug/settings` (`refimages/settings.png` + Blueprint Section 3):**
  - Left inner tab list: `General`, `Workspace`, `Notifications`, `Security`, `API Keys`, `Integrations`, `Billing` (links/summary), `Data & Privacy`, `Appearance`, `Audit Log`.
  - `General`: Workspace Name, Workspace Slug (live availability check), Execution Preferences (Default Timeout, Max Retries, Retry Delay), Automation Settings, Timezone & Date Format (IANA dropdown), Notification Delivery preferences, Danger Zone (`Export Data` + `Delete Workspace` requiring password/TOTP reauthentication modal).
  - `Security`: Active Sessions list (with `"Revoke Session"`), TOTP MFA enrollment modal (QR code, manual key, verification code check, downloadable one-time recovery codes).
  - `Audit Log`: Searchable/filterable paginated table of `auditEvents` (actor, action, target, timestamp, redacted metadata).

## 6. Backend Services & Business Logic
- **MFA Flow:**
  - `POST /auth/mfa/setup`: Generates secret, stores pending encrypted secret in Redis/user record (`mfaPendingSecret`), returns `otpauth://` URI & QR DataURL.
  - `POST /auth/mfa/confirm`: Verifies 6-digit TOTP code -> enables `mfaEnabled: true`, generates 10 one-time recovery codes (returned **once** to user, stored hashed).
  - During `POST /auth/login`: If `user.mfaEnabled`, returns `{ mfaRequired: true, challengeToken }` (short-lived 5m token) instead of session cookies; `POST /auth/mfa/verify` completes login and sets session cookies.
- **Ownership Transfer:** Only current `owner` (with reauth) can transfer `owner` role to an existing active member inside a transaction (old owner becomes `admin`).
- **Workspace Export (`S01`):** Generates JSON/ZIP export strictly scoped to `workspaceId`, stripping `credentials.encryptedBlob`, `encryptedDek`, `nonce`, `apiKeys.hash`, `sessions`, and running `redactSensitive()` across all payloads/logs.
- **Workspace Deletion (`S01`):**
  1. Verifies caller is `owner` and validates current password (or TOTP code) + `confirmSlug === workspace.slug`.
  2. Inside transaction: sets `workspace.deletedAt = now`, disables all `triggers`, marks `queued`/`waiting` `runs` `cancelled`, marks `credentials` & `apiKeys` `revoked`, records `auditEvents`.
  3. Enqueues background purge job in `outbox` to delete workspace object-storage blobs and tenant records asynchronously after retention grace window.

## 7. Database Schemas, Indexes & Migrations
- **Modify `users` (`0013_mfa_and_governance.ts`):** Add `mfaEnabled` (`boolean`), `mfaSecretEncrypted` (`object | null`), `mfaRecoveryCodeHashes` (`string[]`).
- **Ensure `auditEvents` TTL / Retention:** Separate retention policy index (`auditEvents` retained per workspace compliance policy, never blindly purged with temporary run logs).

## 8. API Endpoints with Request & Response Schemas
- `POST /api/v1/auth/mfa/setup` -> `200 { data: { qrDataUrl, manualSecret } }`.
- `POST /api/v1/auth/mfa/confirm` -> `{ code }` -> `200 { data: { recoveryCodes: string[] } }`.
- `POST /api/v1/auth/mfa/disable` -> `{ password, code }` -> `200`.
- `POST /api/v1/auth/mfa/verify` (during login challenge) -> `{ challengeToken, code }` -> `200` + session cookies.
- `POST /api/v1/workspaces/:wid/ownership/transfer` -> `{ targetMembershipId, password }` -> `200`.
- `GET /api/v1/workspaces/:wid/audit?actorId&action&from&to&cursor` -> `200 { data: AuditEventDto[], meta: { nextCursor } }`.
- `POST /api/v1/workspaces/:wid/export` -> `200` (or `202` + download URL / streamed JSON bundle).
- `DELETE /api/v1/workspaces/:wid` -> `{ confirmSlug, password, mfaCode? }` -> `200 { data: { deleted: true } }` (requires owner + valid reauth).

## 9. Authentication & Authorization Requirements
- `viewer` & `editor`: cannot view `Audit Log`, cannot trigger `Export` or `Delete`, cannot manage `Team` (`403`).
- `admin`: can manage Team (`editor`/`viewer`), view Audit Log, trigger Export, cannot delete workspace or transfer ownership (`403`).
- `owner`: full access including `DELETE /workspaces/:wid` and ownership transfer.
- Global Mongo operator injection middleware rejects `$gt`, `$ne`, `$where` in any query/body payload.

## 10. Real-Time Event Requirements
- Revoking a user's membership or deleting a workspace forcefully disconnects their Socket.IO sockets for that `workspace:{id}` room immediately.

## 11. Error Handling, Security & Rollback Requirements
- **Security Test Coverage:** Cross-tenant IDOR, CSRF without token, XSS payloads `<script>alert(1)</script>` in workflow/workspace names, Mongo operator injection `{"email":{"$ne":""}}`, privilege escalation `editor -> owner`.
- **Rollback Strategy:** Disable MFA challenge enforcement (for recovery), revert `0013` user MFA fields.

## 12. Unit, Integration, API & End-to-End Testing
- **Unit (`vitest`):** TOTP generation/verification & replay window, recovery code single-use consumption, `sanitizeMongo` operator blocker, export redactor.
- **Integration (`supertest` + Mongo RS):**
  - **S01 (Export):** `POST /export` contains workflows/runs/masked credential names, **0** plaintext secrets/hashes/DEKs.
  - **S01 (Delete):** `DELETE /workspaces/:wid` without password or wrong slug -> `401`/`422`; non-owner admin -> `403`; owner with valid password -> `200`, triggers disabled, credentials revoked, subsequent requests -> `404`.
  - Security tests: Mongo operator injection in login/search -> `422`; `editor` attempting `PATCH /members/:id` -> `403`.
- **E2E (`playwright`):** Enable TOTP MFA in Settings -> logout -> login with password + TOTP code -> view Audit Log entries -> run Workspace Export -> delete disposable test workspace with reauthentication.

## 13. Postman Testing Instructions
1. Run folder `14 - Governance & Security`.
2. Assert `POST /auth/login` with `{"email":{"$ne":""}}` returns `422`.
3. Assert `POST /workspaces/:wid/export` response contains zero occurrences of test credential secret values.
4. Assert `DELETE /workspaces/:wid` fails with `401` on bad password and succeeds `200` with valid owner password + slug.

## 14. Terminal Commands & Expected Results
```powershell
pnpm db:migrate
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration -- governance-security.integration.test.ts
pnpm test:e2e -- tests/e2e/governance.spec.ts
pnpm exec newman run docs/postman/FlowMate.postman_collection.json -e docs/postman/local.postman_environment.json --folder "14 - Governance & Security"
```
- **Expected Results:** S01 export/delete, MFA enrollment/login, RBAC privilege tests, and injection guards all pass.

## 15. Acceptance Criteria & Completion Checklist
- [ ] TOTP MFA with QR setup and hashed one-time recovery codes works end-to-end.
- [ ] Full RBAC matrix (`owner`, `admin`, `editor`, `viewer`, `approver`), ownership transfer, and Audit Log UI verified.
- [ ] Workspace Export strictly redacts all credentials and secrets (`S01`).
- [ ] Workspace Deletion requires owner reauthentication and disables triggers/runs/credentials (`S01`).
- [ ] Security test suite (IDOR, CSRF, XSS, operator injection, privilege escalation) passes.
