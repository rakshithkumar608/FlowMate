# Phase 01 — Monorepo Foundation, Contracts, Infrastructure & Health Gates

## 1. Phase Objectives & Prerequisites
- **Objective:** Establish the production-grade TypeScript `pnpm` monorepo (`apps/web`, `apps/api`, `apps/worker`, `packages/*`), shared Zod contracts, environment validation, structured logging, MongoDB Replica Set connection + migration framework, Redis connectivity, Express API baseline, Next.js App Router scaffold with same-origin `/api/v1` proxy, OpenAPI 3.1 skeleton, CI pipeline, and live/readiness health endpoints.
- **Prerequisites:**
  - Node.js LTS (`>=22.x`, verified `v22.22.2` locally) and `pnpm` (`>=9.x`, install via `corepack enable` or `npm install -g pnpm`).
  - MongoDB 7.x+ running as a **Replica Set** (MongoDB Atlas free/dev cluster or local single-node RS `rs0`—required for multi-document ACID transactions).
  - Redis 7.x+ compatible with BullMQ (`maxmemory-policy noeviction` recommended).
  - Decision to supersede empty root `client/` and `server/` directories with the Blueprint Section 2 monorepo layout.

## 2. Dependencies on Previous and Upcoming Phases
- **Depends on:** None (Root phase).
- **Blocks / Feeds into:**
  - **Phase 02** (uses `apps/web` Tailwind/shadcn/ui config and design tokens).
  - **Phase 03** (uses `apps/api`, `packages/contracts`, `packages/config`, MongoDB connection, migrations, Postman harness).
  - **Phase 07** (uses `apps/worker`, Redis/BullMQ configuration, Pino logger).

## 3. Technologies & Packages Required
- **Workspace & Tooling:** `pnpm`, `typescript`, `tsx`, `eslint`, `@typescript-eslint/*`, `prettier`, `turbo` (optional task runner, or `pnpm -r`).
- **Backend (`apps/api`, `apps/worker`):** `express`, `helmet`, `cors`, `compression`, `pino`, `pino-http`, `mongodb` (official MongoDB Node.js driver — or `mongoose` with strict schemas; official driver or Mongoose 8 with explicit Zod DTOs—recommend `mongodb` native driver + Zod repository wrappers for zero hidden coercion and clean transactions), `ioredis`, `bullmq`, `zod`.
- **Frontend (`apps/web`):** `next` (App Router), `react`, `react-dom`, `tailwindcss`, `postcss`, `autoprefixer`, `lucide-react`, `clsx`, `tailwind-merge`, `@tanstack/react-query`.
- **Testing & Docs:** `vitest`, `supertest`, `@types/supertest`, `@playwright/test`, `newman`, `@redocly/cli` or `swagger-parser` (OpenAPI validation).

## 4. Exact Files & Folders to Create or Modify
- **Remove (empty placeholders):** `client/`, `server/`
- **Create Root:**
  - `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.eslintrc.cjs`, `.prettierrc`, `.env.example`, `.gitignore` (add `.env`, `node_modules`, `.next`, `dist`, `coverage`)
  - `.github/workflows/ci.yml`
- **Create `packages/config/`:**
  - `package.json`, `tsconfig.json`, `src/env.ts` (Zod env parser for API/Worker/Web), `src/constants.ts`, `src/index.ts`
- **Create `packages/contracts/`:**
  - `package.json`, `tsconfig.json`, `src/api.ts` (standard `{ data, meta: { requestId, nextCursor? } }` and `{ error: { code, message, details?, requestId } }` schemas), `src/health.ts`, `src/index.ts`
- **Create `packages/engine/` & `packages/nodes/`:**
  - `package.json`, `tsconfig.json`, `src/index.ts` (minimal typed entrypoints wired into workspace)
- **Create `apps/api/`:**
  - `package.json`, `tsconfig.json`, `src/server.ts`, `src/app.ts`
  - `src/lib/logger.ts`, `src/lib/mongo.ts`, `src/lib/redis.ts`
  - `src/middleware/requestId.ts`, `src/middleware/errorHandler.ts`, `src/middleware/notFound.ts`
  - `src/routes/health.routes.ts`, `src/routes/index.ts`
- **Create `apps/worker/`:**
  - `package.json`, `tsconfig.json`, `src/index.ts`, `src/lib/logger.ts`, `src/lib/mongo.ts`, `src/lib/redis.ts`
- **Create `apps/web/`:**
  - `package.json`, `tsconfig.json`, `next.config.ts` (rewrites `/api/v1/:path*` to `API_INTERNAL_URL/api/v1/:path*`)
  - `tailwind.config.ts` (FlowMate design tokens), `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx` (placeholder status check), `src/lib/api-client.ts`
- **Create `scripts/` & `docs/`:**
  - `scripts/migrate.ts`, `scripts/migrations/0001_init_migrations_collection.ts`
  - `docs/openapi.yaml` (OpenAPI 3.1.0 base spec with `/health/live`, `/health/ready`, standard error components)
  - `docs/postman/FlowMate.postman_collection.json`, `docs/postman/local.postman_environment.json`

## 5. Frontend Screens & Component Requirements
- Configure `apps/web` with Inter Google Font (`next/font/google`), Tailwind CSS theme tokens matching Blueprint Section 3:
  - Surfaces `#FFFFFF`, canvas background `#F8FAFC`, primary emerald `#059669`, active mint `#D1FAE5`, primary text `#0F172A`, secondary text `#64748B`, border `#E2E8F0`, error `#DC2626`, warning `#F59E0B`, info `#2563EB`, node-only purple `#6366F1`.
- Temporary `/` health verification route (replaced in Phase 02) confirming Next.js + `/api/v1/health/ready` same-origin proxy works end-to-end.
- Loading, error, and success boundary primitives (`QueryProvider`, `ErrorBoundary`, `Toast` provider).

## 6. Backend Services & Business Logic
- **Env Validation (`packages/config/src/env.ts`):** Fail fast on boot if required variables (`MONGODB_URI`, `REDIS_URL`, `SESSION_SIGNING_KEY`, `ENCRYPTION_KEY`) are missing or malformed. Optional OAuth/provider keys default to disabled flags.
- **MongoDB Client (`apps/api/src/lib/mongo.ts`):** Singleton client with replica set verification (`hello` command checks `setName` or Atlas SRV) and graceful `SIGINT`/`SIGTERM` close.
- **Redis Client (`apps/api/src/lib/redis.ts`):** `ioredis` connection configured with `maxRetriesPerRequest: null` (required by BullMQ) and health ping.
- **Health Service:**
  - `/health/live`: Process-only liveness check (no external DB calls).
  - `/health/ready`: Verifies live MongoDB `ping` + replica set status and Redis `PING`; returns `503` if any core dependency is down without leaking connection strings or credentials.
- **Worker Bootstrap (`apps/worker/src/index.ts`):** Connects to MongoDB and Redis, logs ready heartbeat, handles `SIGTERM`/`SIGINT` graceful shutdown.

## 7. Database Schemas, Indexes & Migrations
- **Collection `_migrations`:**
  - Fields: `_id` (`string`, migration ID e.g. `"0001_init"`), `appliedAt` (`Date`), `checksum` (`string`).
  - Migration runner `scripts/migrate.ts` acquires a distributed lock or atomic insert, applies pending ordered migrations idempotently, and verifies checksums.
- **MongoDB Replica Set Gate:** Migration script verifies `db.admin().command({ hello: 1 })` supports transactions before proceeding.

## 8. API Endpoints with Request & Response Schemas
- `GET /api/v1/health/live`
  - **200 OK:** `{ "data": { "status": "ok", "service": "api", "uptimeSec": 12.4 }, "meta": { "requestId": "..." } }`
- `GET /api/v1/health/ready`
  - **200 OK:** `{ "data": { "status": "ready", "checks": { "mongodb": "up", "redis": "up" } }, "meta": { "requestId": "..." } }`
  - **503 Service Unavailable:** `{ "error": { "code": "DEPENDENCY_UNAVAILABLE", "message": "Service dependencies not ready", "requestId": "..." } }`

## 9. Authentication & Authorization Requirements
- Health endpoints are public with minimal surface exposure (no internal URIs, hostnames, stack traces, or versions).
- `Helmet` security headers enabled, strict `CORS` allowlist driven by `APP_URL`, request body JSON size cap (`1mb` default), `X-Request-Id` propagation.

## 10. Real-Time Event Requirements
- None in Phase 01 (Socket.IO added in Phase 10). Event envelope schema `{ eventId, workspaceId, runId?, sequence, type, occurredAt, data }` is stubbed in `packages/contracts`.

## 11. Error Handling, Security & Rollback Requirements
- **Error Handling:** Centralized Express error middleware converts Zod `ZodError` -> `422 VALIDATION_ERROR`, malformed JSON -> `400 BAD_REQUEST`, unknown errors -> `500 INTERNAL_ERROR` with stack trace logged only in Pino (never returned in HTTP response).
- **Secrets Hygiene:** `.env.example` committed with empty placeholders; `.env` gitignored; pre-commit or CI secret-scan job configured.
- **Rollback Strategy:** Purely additive greenfield scaffold; rollback is `git revert` or dropping `_migrations` in local dev DB.

## 12. Unit, Integration, API & End-to-End Testing
- **Unit (`vitest`):** `packages/config` env parser tests (missing keys fail, valid keys pass, optional integration flags default false); `packages/contracts` API envelope schema tests.
- **Integration (`supertest` + real Mongo RS + real Redis):** `GET /api/v1/health/live` -> `200`; `GET /api/v1/health/ready` -> `200` when Mongo/Redis healthy, `503` when mocked/disconnected dependency fails.
- **Contract:** Validate `docs/openapi.yaml` against OpenAPI 3.1 specification.

## 13. Postman Testing Instructions
1. Import `docs/postman/FlowMate.postman_collection.json` and `docs/postman/local.postman_environment.json`.
2. Set `baseUrl = http://localhost:3000/api/v1` (testing via Next.js proxy) and run folder `01 - Health`.
3. Assert `GET {{baseUrl}}/health/live` returns `200` with `data.status === "ok"` and `meta.requestId` present.
4. Assert `GET {{baseUrl}}/health/ready` returns `200` with `data.checks.mongodb === "up"` and `data.checks.redis === "up"`.

## 14. Terminal Commands & Expected Results
```powershell
corepack enable
pnpm install
# Configure .env from .env.example with local Mongo RS & Redis URLs
pnpm db:migrate
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm build
pnpm exec newman run docs/postman/FlowMate.postman_collection.json -e docs/postman/local.postman_environment.json --folder "01 - Health"
```
- **Expected Results:** Zero lint/TS errors; migration `0001_init` recorded; all unit & integration tests pass; `apps/web`, `apps/api`, and `apps/worker` build cleanly; Newman health assertions pass (`0` failed).

## 15. Acceptance Criteria & Completion Checklist
- [ ] Empty `client/` and `server/` folders replaced cleanly with Blueprint `apps/*` and `packages/*` pnpm workspaces.
- [ ] `pnpm db:migrate` runs idempotently against a MongoDB Replica Set.
- [ ] `apps/web` proxies `/api/v1/*` to `apps/api` over same-origin.
- [ ] `/health/live` and `/health/ready` return schema-valid responses and pass OpenAPI validation.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:integration`, and `pnpm build` pass cleanly.
