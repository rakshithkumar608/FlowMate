# FlowMate Roadmap

> **Focus Strategy:** Ship a sharp, unforgettable **v0.1 core** first (*Build → Run → Fail → Inspect → Resume Without Duplicates*), then expand triggers, integrations, and self-hosting. Do not spread effort across billing or marketplaces before the recovery loop works end-to-end.

All items reflect actual repository status.

## ✅ Completed (Phases 01–04)
- [x] **Phase 01** — Monorepo foundation (`apps/web`, `apps/api`, `apps/worker`, `packages/*`), env validation, CI, MongoDB RS + Redis health probes
- [x] **Phase 02** — Design system, landing page, `/features`, `/pricing`, `/docs`, `/status` backed by real MongoDB plans
- [x] **Phase 03** — Identity & auth (Argon2id, email verification with auto-login, rotating refresh cookies + replay detection, CSRF, browser-bound Google/GitHub OAuth PKCE)
- [x] **Phase 04** — Multi-tenant workspaces, `TenantRepository`, RBAC, verified-email invitations, notifications, audit log, onboarding wizard, canonical 240px/64px `AppShell`

## 🔨 v0.1 — The Killer Core *(Current Focus)*
- [ ] **Phase 05** — Node registry (18 built-in definitions), Kahn DAG validator, safe expression parser, optimistic revision locking (`409`), immutable `workflowVersions`, `/w/:slug/workflows`
- [ ] **Phase 06** — Visual Workflow Studio (`@xyflow/react`), schema-driven inspector, **visual version diff viewer**, Git-friendly JSON export (positions separated from logic)
- [ ] **Phase 07** — Durable execution engine, transactional outbox, BullMQ worker with lease + fencing tokens, manual runs
- [ ] **Core Execution Viewer + Safe Checkpoint Resume** *(pulled forward from Phases 10–11)* — step timeline, `Uncertain Effect` badges, optional `inputOverride` on resume, and linked recovery runs that never blindly repeat completed side effects

## 🔜 v0.2 — Real Triggers & Core Integrations
- [ ] Signed HMAC **Webhook** trigger & **Schedule (Cron)** trigger
- [ ] AES-GCM encrypted Credentials Vault
- [ ] SSRF-safe **HTTP**, **MongoDB**, and **Email / Slack** adapters with real test-account verification

## 🚀 v1.0 — Launch & Differentiate
- [ ] Zero-risk **Simulation / Dry-Run mode** (no production side effects)
- [ ] **Interactive "Break It & Resume" public sandbox** on `/` (try recovery in 20s with zero signup)
- [ ] One-command self-hosting **`docker-compose.yml`** (MongoDB RS + Redis + API + Worker + Web)
- [ ] Load/fault-injection testing, backups, observability, and deployment docs

## ⏸ Deferred (Post-v1.0)
- [ ] Public template marketplace
- [ ] Declarative custom nodes editor
- [ ] Full analytics charts & CSV exports
- [ ] Billing / Razorpay / Stripe subscriptions & hosted checkout
- [ ] TOTP MFA & additional OAuth providers (GitHub, Google Sheets, Notion, Discord)
