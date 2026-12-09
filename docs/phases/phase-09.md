# Phase 09 — External OAuth & Provider Integrations (Gmail, Slack, GitHub, Sheets, Notion, Discord)

## 1. Phase Objectives & Prerequisites
- **Objective:** Implement and verify the six remaining initial external integration adapters (`gmail`, `slack`, `github`, `google_sheets`, `notion`, `discord`) with official-API-verified request shapes, per-provider OAuth2 connection flows (`state` + expiry + `workspaceId` binding), distributed Redis token-refresh locks, rate-limit/429 handling, pagination, error normalization, and real test-account smoke verification.
- **Prerequisites:** Phase 08 (AES-256-GCM Credentials Vault, `connections` health tracking, SSRF-safe HTTP client, Worker runtime).
- **External Prerequisites (Owner Action Required Before Smoke Tests):** Developer app client IDs/secrets and test accounts for Google Cloud (Gmail + Sheets OAuth), Slack (Bot OAuth / test workspace), GitHub (OAuth App / scoped test PAT), Notion (OAuth / internal test integration), and Discord (test webhook / bot). Unavailable provider env keys must explicitly disable that provider in the UI (`"Provider Not Configured"`) rather than faking Connected status.

## 2. Dependencies on Previous and Upcoming Phases
- **Depends on:** Phase 08.
- **Feeds into:**
  - **Phase 11:** Tests real `429` rate limit retry, `401` revoked token handling, and `reconcile(effectKey)` on GitHub/Slack/Gmail.
  - **Phase 15:** End-to-End Live Demonstration uses real test MongoDB + Slack/Gmail accounts.

## 3. Technologies & Packages Required
- **Official Provider SDKs / HTTP Clients (verified against official docs at implementation time):**
  - `googleapis` (Gmail API v1 `users.messages.send` + Google Sheets API v4 `spreadsheets.values.append` / `update`, or lightweight official REST calls via `fetch`)
  - `@slack/web-api` (`chat.postMessage`, `conversations.list`)
  - `@octokit/rest` (GitHub `issues.create`, `issues.update`)
  - `@notionhq/client` (Notion `pages.create`, `pages.update`, `databases.query`)
  - Discord REST Webhook / Bot API v10 (`POST /webhooks/:id/:token` or `channels/:id/messages`)
- **Concurrency:** Redis-based distributed lock (`redlock` or atomic `SET key val PX 15000 NX` + Lua release) for OAuth access token refresh.

## 4. Exact Files & Folders to Create or Modify
- **Modify `packages/config/src/env.ts`:** Optional provider client ID/secret pairs (`GOOGLE_INTEGRATION_CLIENT_ID/SECRET`, `SLACK_CLIENT_ID/SECRET`, `GITHUB_INTEGRATION_CLIENT_ID/SECRET`, `NOTION_CLIENT_ID/SECRET`).
- **Create `packages/nodes/src/adapters/`:**
  - `oauth-token-manager.ts` (Redis distributed lock per `credentialId`, refreshes expired OAuth access token atomically and persists rotated encrypted token back to `credentials`)
  - `gmail.adapter.ts` (`gmail.send_email` — non-idempotent `sideEffectClass: "non_idempotent"`, RFC 2822 MIME builder, `testConnection` via `users.getProfile`)
  - `google-sheets.adapter.ts` (`sheets.append_row`, `sheets.update_row`, `testConnection` via `spreadsheets.get`)
  - `slack.adapter.ts` (`slack.post_message`, channel allowlist check, `testConnection` via `auth.test`)
  - `github.adapter.ts` (`github.create_issue`, `testConnection` via `users.getAuthenticated`)
  - `notion.adapter.ts` (`notion.create_page`, `notion.update_page`, `testConnection` via `users.me`)
  - `discord.adapter.ts` (`discord.post_webhook`, `testConnection` via `GET` webhook metadata)
- **Modify `apps/api/src/`:**
  - `services/integrationOAuth.service.ts` (builds provider authorize URL with minimal scopes, stores Redis `oauth_conn_state:{state}` with `workspaceId`, `userId`, `provider`, `expiresAt: +10m`; validates state & exchanges code, saves encrypted tokens + creates `connections` record)
  - `controllers/integration.controller.ts` & `routes/integration.routes.ts` (`GET W/connections/oauth/:provider/start`, `GET /integrations/oauth/:provider/callback`)
- **Modify `apps/web/src/features/integrations/`:**
  - Connect modals for token/webhook providers (Discord webhook, GitHub PAT option) and OAuth redirect flow for Gmail, Google Sheets, Slack, GitHub, Notion; explicit `"Not Configured on Server"` badge when server env vars are missing.
- **Create `tests/smoke/providers.smoke.ts`** (opt-in real sandbox/test-account smoke script, skipped only when test env credentials not provided and reported honestly).

## 5. Frontend Screens & Component Requirements
- **`/w/:slug/integrations` (`refimages/integration.png`):**
  - Displays all initial integrations (`Webhook`, `Schedule`, `HTTP Request`, `MongoDB`, `Gmail`, `Slack`, `GitHub`, `Google Sheets`, `Notion`, `Discord`) with truthful status: `Connected` (verified health), `Needs Reconnect` (401/revoked), `Not Connected`, or `Unconfigured` (missing server OAuth app credentials).
  - Clicking `Connect` on OAuth providers opens OAuth flow and returns cleanly to `/w/:slug/integrations?connected=slack`.
  - Clicking `Manage` allows selecting allowed Slack channels / Google Sheet IDs / GitHub repos, running `Test Connection`, or `Revoke`.

## 6. Backend Services & Business Logic
- **OAuth State & Workspace Binding (`I01`):**
  - `start`: Requires authenticated workspace `admin`/`owner`, generates 32-byte random `state`, binds `{ workspaceId, userId, provider, redirectSlug, createdAt }` in Redis with `600s` TTL.
  - `callback`: Validates `state` exists, matches current authenticated session `userId` (preventing Login/OAuth CSRF), deletes one-time `state` key immediately, exchanges code for access/refresh tokens, encrypts with `KmsService` (AAD bound to `workspaceId`), creates `credentials` + `connections` (`health: "healthy"`).
- **Distributed Token Refresh Lock:**
  - Before executing Gmail / Google Sheets / Slack / Notion adapter, if `tokenExpiresAt <= now + 60s`, worker acquires Redis lock `lock:refresh:${credentialId}`. Only one worker refreshes and writes new encrypted ciphertext; concurrent workers re-read updated token after lock release.
- **Error Normalization & Rate Limits:**
  - Provider `429` extracts `Retry-After` header and classifies as `RATE_LIMITED` (retryable); `401`/`403` marks `connections.health = "degraded"` and classifies as `AUTH_FAILED` (non-retryable).

## 7. Database Schemas, Indexes & Migrations
- Uses `credentials` and `connections` collections from Phase 08; adds optional `metadata` (`{ externalAccountEmail, workspaceName, tokenExpiresAt }`) field and `scripts/migrations/0008_integration_metadata.ts` if index updates needed (`{ workspaceId: 1, health: 1 }`).

## 8. API Endpoints with Request & Response Schemas
- `GET /api/v1/workspaces/:wid/connections/oauth/:provider/start` -> `200 { data: { authorizeUrl } }` or `302 Redirect` (`503 PROVIDER_UNCONFIGURED` if env missing).
- `GET /api/v1/integrations/oauth/:provider/callback?code=...&state=...` -> `302 Redirect` to `/w/:slug/integrations?status=connected|error`.
- `POST /api/v1/workspaces/:wid/connections/:id/test` -> runs real provider ping (`auth.test`, `users.getProfile`, etc.) -> `200 { data: { health: "healthy" | "degraded", testedAt, details } }`.

## 9. Authentication & Authorization Requirements
- OAuth `callback` checks `state` **and** verifies active authenticated session belongs to `state.userId` and holds `credential:manage` capability in `state.workspaceId`.
- Provider tokens stored encrypted with `workspaceId` AAD; never returned to frontend.

## 10. Real-Time Event Requirements
- Connection health changes trigger `auditEvents` (`connection.connected`, `connection.revoked`, `connection.failed`).

## 11. Error Handling, Security & Rollback Requirements
- **Strict Scope Minimization:** Request only required scopes (e.g., `https://www.googleapis.com/auth/gmail.send`, Slack `chat:write`, GitHub `public_repo`/`repo` per user choice).
- **No Fake Healthy Status:** If `testConnection` fails, persist `health: "degraded"` and redacted error reason.
- **Rollback Strategy:** Disable OAuth callback routes, revoke test connections, remove provider adapters from registry.

## 12. Unit, Integration, API & End-to-End Testing
- **Unit (`vitest`):** MIME email construction, provider error normalization (`429`, `401`, `403`, `400`), distributed lock refresh race simulation (two concurrent callers -> only 1 refresh API call).
- **Integration (`supertest` + deterministic HTTP stubs e.g. `msw` / `nock` for failure paths + real Redis):**
  - **I01:** OAuth callback with missing/mismatched `state` -> rejected `400/403`; valid callback encrypts token (`credentials.encryptedBlob` non-plaintext).
  - **I02:** `POST /connections/:id/test` returns accurate `healthy`/`degraded`; `POST /revoke` clears token and blocks workflow execution.
- **Real Sandbox / Test-Account Smoke Suite (`tests/smoke/providers.smoke.ts`):**
  - Runs against real configured test accounts: sends test email via Gmail, posts message to test Slack channel & Discord webhook, creates test GitHub issue, appends test row to Google Sheet, creates test Notion page. Must pass for every enabled integration before marking that integration complete.

## 13. Postman Testing Instructions
1. Run folder `09 - External Providers`.
2. Execute `GET /workspaces/:wid/connections/oauth/slack/start` -> verify valid authorize URL with `state` param; test callback with forged `state=invalid` -> assert `400/403`.
3. Execute `POST /connections/:id/test` against connected test account -> assert `200` with `data.health === "healthy"`.

## 14. Terminal Commands & Expected Results
```powershell
pnpm db:migrate
pnpm lint
pnpm typecheck
pnpm test -- packages/nodes
pnpm test:integration -- providers.integration.test.ts
pnpm exec tsx tests/smoke/providers.smoke.ts
pnpm build
```
- **Expected Results:** I01 & I02 pass; distributed token refresh lock test passes; real test-account smoke tests pass for all configured providers (unconfigured providers explicitly reported as disabled).

## 15. Acceptance Criteria & Completion Checklist
- [ ] All 6 external adapters (`gmail`, `slack`, `github`, `google_sheets`, `notion`, `discord`) implemented matching official API contracts.
- [ ] OAuth `state` + expiry + `workspaceId` + `userId` binding enforced (`I01`).
- [ ] Distributed Redis token refresh lock prevents concurrent refresh race conditions.
- [ ] Real test-account smoke verification succeeds for every enabled provider (`I02`), and unconfigured providers are honestly disabled.
