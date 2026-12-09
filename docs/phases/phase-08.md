# Phase 08 — Encrypted Credentials Vault, Outbound Security & Core Triggers/Adapters

## 1. Phase Objectives & Prerequisites
- **Objective:** Build the AES-256-GCM envelope-encrypted Credentials Vault (`/w/:slug/credentials`), API Keys & Webhooks management (`/w/:slug/integrations` Catalogue, My Connections, API Keys, Webhooks tabs), SSRF-hardened outbound HTTP adapter, Scoped MongoDB CRUD adapter, signed Webhook trigger ingestion (`POST /api/v1/hooks/:publicId`), and timezone/DST-aware Cron Schedule trigger runner.
- **Prerequisites:** Phase 07 (worker runtime, node execution pipeline, `triggers` collection).

## 2. Dependencies on Previous and Upcoming Phases
- **Depends on:** Phase 07.
- **Feeds into:**
  - **Phase 09:** External OAuth providers (Gmail, Slack, GitHub, Google Sheets, Notion, Discord) store encrypted tokens in this Credentials Vault & Connections system.
  - **Phase 11:** Credential revocation & HTTP/MongoDB failures drive retry/resume tests.
  - **Phase 13:** Declarative Custom Nodes reuse the SSRF-hardened HTTP executor.

## 3. Technologies & Packages Required
- **Backend:** Node `crypto` (AES-256-GCM, HMAC-SHA256 timing-safe compare), `dns/promises` + `ipaddr.js` (SSRF IPv4/IPv6 CIDR blocking), `cron-parser` + `luxon` (IANA timezone & DST cron evaluation), `mongodb` (scoped external client pool with strict timeouts).
- **Frontend:** `lucide-react`, `@tanstack/react-query`, `react-hook-form`.

## 4. Exact Files & Folders to Create or Modify
- **Create/Modify `packages/contracts/src/`:**
  - `credentials.ts` (`CredentialDto` — masked preview only, never plaintext; `CreateCredentialRequest`, `RotateCredentialRequest`, `ConnectionDto`, `ApiKeyDto`, `WebhookTriggerDto`)
- **Create `packages/nodes/src/adapters/`:**
  - `ssrf-guard.ts` (validates URL scheme `https`/`http`, resolves DNS, rejects loopback `127.0.0.0/8`, RFC1918 `10/8`, `172.16/12`, `192.168/16`, link-local/metadata `169.254.0.0/16`, IPv6 `::1`/`fc00::/7`/`fe80::/10`, disables unsafe redirects or re-validates every hop, pins resolved IP/custom lookup to block DNS rebinding)
  - `http.adapter.ts` (method, URL, headers, query, JSON body, timeout, response byte limit `1MB`, idempotency header option)
  - `mongodb.adapter.ts` (scoped connection URI, collection allowlist, structured `findOne | insertOne | updateOne | deleteOne` only; blocks `$where`, `$function`, admin commands)
- **Create `apps/api/src/`:**
  - `services/kms.service.ts` (envelope encryption with `ENCRYPTION_KEY`, `keyVersion`, unique 96-bit IV, AAD = `${workspaceId}:${credentialId}`)
  - `repositories/credential.repo.ts`, `repositories/connection.repo.ts`, `repositories/apiKey.repo.ts`
  - `services/credential.service.ts`, `services/connection.service.ts`, `services/webhookIngestion.service.ts`, `services/apiKey.service.ts`
  - `controllers/credential.controller.ts`, `controllers/integration.controller.ts`, `controllers/hook.controller.ts`
  - `routes/credential.routes.ts`, `routes/integration.routes.ts`, `routes/hook.routes.ts`
  - `scripts/migrations/0007_credentials_connections.ts`
- **Create `apps/worker/src/scheduler/`:**
  - `cron-scheduler.ts` (scans enabled schedule `triggers` where `nextFireAt <= now`, claims & advances `nextFireAt` in transaction with `triggerKey = sched:${triggerId}:${occurrenceUtc}` dedupe)
- **Create `apps/web/src/`:**
  - `features/credentials/` (`credentials-table.tsx`, `create-credential-dialog.tsx`, `rotate-credential-dialog.tsx`, `delete-credential-dialog.tsx` showing dependent workflows)
  - `features/integrations/` (`integration-hub.tsx`, `my-connections-tab.tsx`, `api-keys-tab.tsx`, `webhooks-tab.tsx`)
  - `app/(app)/w/[slug]/credentials/page.tsx`
  - `app/(app)/w/[slug]/integrations/page.tsx`
- **Modify `docs/openapi.yaml`** & `docs/postman/FlowMate.postman_collection.json`.

## 5. Frontend Screens & Component Requirements
- **`/w/:slug/credentials` (`refimages/Credentials.png`):**
  - 4 real KPI cards: `Total Credentials`, `Active Credentials`, `Expiring Soon`, `Expired`.
  - Tabs: `All Credentials`, `By Integration`, `Recently Used`.
  - Table shows Name, Integration badge, Type, **Secret (Masked)** e.g. `sk-••••••••d3f4` (no copy-plaintext button; never reveals stored plaintext!), Status (`Active`, `Revoked`, `Expiring Soon`, `Expired`), Last Tested/Updated, Actions (`Test Connection`, `Rotate`, `Revoke`, `Delete`).
  - Delete dialog queries dependent workflows first and warns user before deletion/revocation.
- **`/w/:slug/integrations` (`refimages/integration.png`):**
  - Tabs: `Integration Hub` (catalogue of actual implemented nodes: Webhook, Schedule, HTTP Request, MongoDB + Phase 09 providers marked `"Coming / Connect"`), `My Connections`, `API Keys`, `Webhooks`.
  - `API Keys` tab: generate workspace API key (shows full secret **once** on creation modal, stores prefix + SHA-256 hash), revoke key.
  - `Webhooks` tab: view generated `/api/v1/hooks/:publicId` URL, signing secret rotation, replay window status.

## 6. Backend Services & Business Logic
- **Envelope Encryption (`KmsService`):**
  - Encrypts secret JSON with AES-256-GCM using a data encryption key (DEK) wrapped by master key (`ENCRYPTION_KEY` in dev, KMS provider interface in prod), unique 12-byte random nonce, and `aad = Buffer.from("${workspaceId}:${credentialId}")` so ciphertext cannot be transplanted across tenants!
  - `CredentialService.revoke` / `rotate`: Updates `credentials` + invalidates Redis worker credential cache (`pub/sub` or short TTL + version check) + flags `connections.health = "revoked"` if revoked.
- **Webhook Trigger (`POST /api/v1/hooks/:publicId`):**
  - Captures raw body buffer prior to JSON parsing for HMAC-SHA256 verification (`X-FlowMate-Signature: t=<unix>,v1=<hex>` or configured secret header).
  - Enforces replay window (`|now - t| <= 300s`), body size `<= 1MB`, per-webhook rate limit, and `X-FlowMate-Event-Id` deduplication via `runs.triggerKey = hook:${triggerId}:${eventId}` unique index.
  - Inserts `runs` + `outbox` in transaction and returns `202 { data: { runId, status: "queued" } }`.
- **Schedule Trigger (`cron-scheduler.ts`):**
  - Uses `cron-parser` + `luxon` with workspace/trigger IANA timezone (e.g., `Asia/Kolkata`, `America/New_York`).
  - DST policy: non-existent spring-forward time skips to next valid occurrence; ambiguous fall-back runs once at first occurrence.
  - Missed-run policy: `skip` by default (advances `nextFireAt` to next future occurrence), or `bounded_catchup` (max 3 missed runs).

## 7. Database Schemas, Indexes & Migrations
- **`credentials`:** `_id`, `workspaceId`, `name`, `provider`, `type` (`"api_key" | "connection_uri" | "oauth" | "webhook_secret"`), `maskedPreview`, `encryptedBlob`, `encryptedDek`, `nonce`, `authTag`, `keyVersion` (`int`), `scopes` (`string[]`), `status` (`"active" | "revoked" | "expired"`), `expiresAt` (`Date | null`), `lastTestedAt` (`Date | null`), `lastUsedAt` (`Date | null`), `createdBy`, `createdAt`, `updatedAt`.
  - Indexes: `{ workspaceId: 1, name: 1 }` (`unique: true`), `{ workspaceId: 1, provider: 1 }`.
- **`connections`:** `_id`, `workspaceId`, `provider`, `name`, `credentialId` (`ObjectId`), `scopes` (`string[]`), `health` (`"healthy" | "degraded" | "revoked" | "untested"`), `lastError` (`string | null`), `lastCheckedAt` (`Date | null`), `createdAt`, `updatedAt`.
  - Indexes: `{ workspaceId: 1, provider: 1 }`.
- **`apiKeys`:** `_id`, `workspaceId`, `name`, `prefix` (`string`), `hash` (`string`), `scopes` (`string[]`), `createdBy`, `lastUsedAt`, `expiresAt`, `revokedAt`, `createdAt`.
  - Indexes: `{ hash: 1 }` (`unique: true`), `{ workspaceId: 1, revokedAt: 1 }`.

## 8. API Endpoints with Request & Response Schemas
- `GET /api/v1/integrations` -> `200 { data: IntegrationCatalogItem[] }`.
- `GET/POST /api/v1/workspaces/:wid/credentials` -> `POST { name, provider, type, secretPayload, expiresAt? }` -> `201 { data: CredentialDto }` (never returns `secretPayload`).
- `PATCH/DELETE /api/v1/workspaces/:wid/credentials/:id` -> `DELETE` returns `409` if referenced by active workflows unless `force=true` or shows `?checkDependents=true`.
- `POST /api/v1/workspaces/:wid/credentials/:id/rotate` -> `{ secretPayload }` -> `200`.
- `POST /api/v1/workspaces/:wid/credentials/:id/test` -> `200 { data: { ok, latencyMs, message } }`.
- `GET/POST /api/v1/workspaces/:wid/connections` -> `201 { data: ConnectionDto }`.
- `GET/PATCH/DELETE /api/v1/workspaces/:wid/connections/:id`.
- `POST /api/v1/workspaces/:wid/connections/:id/test` & `/revoke`.
- `GET/POST /api/v1/workspaces/:wid/api-keys`, `DELETE /api/v1/workspaces/:wid/api-keys/:id`.
- `GET/POST /api/v1/workspaces/:wid/webhooks`, `PATCH/DELETE /api/v1/workspaces/:wid/webhooks/:id`.
- `POST /api/v1/hooks/:publicId` (public signed trigger, raw body verified) -> `202 { data: { runId, status: "queued" } }`.

## 9. Authentication & Authorization Requirements
- `viewer` & `editor`: cannot view/create/rotate/revoke credentials (`403`); `editor` can **reference** an authorized `connectionId` inside a workflow without ever reading plaintext secrets.
- `admin` & `owner`: full credential, connection, API key, and webhook management.
- Cross-tenant `credentialId` inside a workflow graph is rejected at validation & runtime (`403`/`404`).

## 10. Real-Time Event Requirements
- Webhook & schedule runs emit standard `run.created` / `node.*` `runEvents` to `outbox` (streamed in Phase 10).

## 11. Error Handling, Security & Rollback Requirements
- **SSRF Defense (`I03`):** Blocks `http://127.0.0.1`, `http://169.254.169.254/latest/meta-data/`, `http://10.0.0.1`, DNS resolving to private IP, and `302` redirects pointing to private IPs.
- **MongoDB Node Safety:** Validates collection against allowlist; runs with explicit `maxTimeMS(10000)`.
- **Rollback Strategy:** Disable `hooks` endpoint & cron scheduler; drop `0007` collections.

## 12. Unit, Integration, API & End-to-End Testing
- **Unit (`vitest`):** AES-GCM encrypt/decrypt + tampered AAD fails, `ssrf-guard` IPv4/IPv6 private CIDR & redirect checks, `cron-parser` DST spring-forward/fall-back tests.
- **Integration (`supertest` + real Mongo RS + Redis + Worker):**
  - **R01:** Signed webhook `POST /hooks/:publicId` -> `202` and real workflow run executes; bad HMAC signature or stale timestamp -> `401`/`403`; duplicate `X-FlowMate-Event-Id` -> no second run/effect.
  - **I02:** Connection test with valid local test MongoDB -> `healthy`; invalid URI -> `degraded` with redacted error; revoke blocks subsequent workflow run.
  - **I03:** HTTP node targeting `127.0.0.1` / `169.254.169.254` / redirect to localhost -> blocked with `SSRF_BLOCKED`.
- **E2E (`playwright`):** Add MongoDB credential in `/credentials`, test connection in `/integrations`, verify secret is masked on reload, check dependent workflow warning before delete.

## 13. Postman Testing Instructions
1. Run folder `08 - Credentials & Webhooks`.
2. Create MongoDB credential -> assert response masks secret.
3. Activate webhook workflow -> use Postman Pre-request Script to compute `HMAC-SHA256` signature `t=<epoch>,v1=<hex>` over raw JSON body -> `POST /hooks/:publicId` -> assert `202` -> send invalid signature -> assert `401` -> resend same `X-FlowMate-Event-Id` -> assert deduplicated response.

## 14. Terminal Commands & Expected Results
```powershell
pnpm db:migrate
pnpm lint
pnpm typecheck
pnpm test -- packages/nodes
pnpm test:integration -- credentials-hooks.integration.test.ts
pnpm test:e2e -- tests/e2e/credentials-integrations.spec.ts
pnpm exec newman run docs/postman/FlowMate.postman_collection.json -e docs/postman/local.postman_environment.json --folder "08 - Credentials & Webhooks"
```
- **Expected Results:** Encryption AAD, SSRF blocking (I03), HMAC webhook ingestion (R01), connection health & revocation (I02), and schedule DST unit tests all pass.

## 15. Acceptance Criteria & Completion Checklist
- [ ] AES-256-GCM envelope encryption binds `workspaceId + credentialId` AAD; zero plaintext leaks in API/logs.
- [ ] SSRF guard blocks private/link-local/metadata IPs, DNS rebinding, and unsafe redirects.
- [ ] Scoped MongoDB CRUD node executes real reads/writes against test MongoDB collection.
- [ ] Signed Webhook trigger (`202` + replay/dedupe) and IANA/DST Schedule trigger execute real runs.
- [ ] `/w/:slug/credentials` and `/w/:slug/integrations` fully functional; R01, I02, I03 tests pass.
