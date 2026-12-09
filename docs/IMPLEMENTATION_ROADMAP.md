# FlowMate — Master Implementation Roadmap & Dependency Graph

> **Status:** Planning Specification (Pre-Implementation)
> **Source Authority:** [FlowMate_Blueprint.md](file:///d:/Top%205%20projects/FlowMate/docs/FlowMate_Blueprint.md) & UI Reference Images (`refimages/`)
> **Core Stack:** MongoDB (Replica Set), Express.js, Next.js (App Router), Node.js, TypeScript, Redis + BullMQ, Socket.IO, React Flow (`@xyflow/react`), Tailwind CSS + shadcn/ui, Zod, Vitest, Supertest, Playwright, Newman/Postman.

---

## 1. Architectural & Governance Summary

1. **Monorepo Structure (`pnpm` workspaces):**
   - `apps/web` — Next.js App Router frontend, same-origin `/api/v1` reverse proxy, shared `AppShell`.
   - `apps/api` — Express.js REST API, auth/RBAC middleware, transactional outbox writer, Socket.IO server (`@socket.io/redis-adapter`), billing & external webhook endpoints.
   - `apps/worker` — Isolated Node.js worker runtime, BullMQ job processors, outbox dispatcher, cron/wake scheduler, lease & dead-letter reconciler.
   - `packages/config` — Shared ESLint, TypeScript, Tailwind, and environment validation schemas.
   - `packages/contracts` — Shared Zod DTOs, API response/error envelopes, Socket.IO event schemas, RBAC capability definitions.
   - `packages/engine` — Deterministic DAG graph validator (Kahn's topological sort), restricted expression mapper (`{{nodes.<id>.output.<path>}}`), run/node state machine, retry classifier.
   - `packages/nodes` — Versioned node registry, adapter interface, core logic executors, SSRF-hardened outbound HTTP, MongoDB, and OAuth/token provider adapters.
   - `docs/openapi.yaml` — Incrementally expanded OpenAPI 3.1 contract per phase.
   - `docs/postman/` — Versioned Postman collection + local/staging environments (`Newman` CI gate).
   - `tests/e2e` & `tests/load` — Playwright browser suites and k6/Artillery load & fault-injection suites.
   - *Note on existing empty `client/` and `server/` directories:* These empty placeholder folders in the git root will be superseded and removed in Phase 01 in favor of the Blueprint Section 2 monorepo layout (`apps/web`, `apps/api`, `apps/worker`, `packages/*`).

2. **Canonical Design System Resolution (Blueprint vs. Mockup Conflicts):**
   - **Palette & Surfaces:** White surfaces `#FFFFFF`, canvas background `#F8FAFC`, primary emerald `#059669`, active mint `#D1FAE5`, primary text `#0F172A`, secondary text `#64748B`, borders `#E2E8F0`, error `#DC2626`, warning `#F59E0B`, info `#2563EB`. Purple `#6366F1` is permitted **only** for node accents in the Studio. (Blue sidebar accents in `Approvels.png`, `Templates.png`, `Team.png` are overridden by emerald/mint.)
   - **Shared `AppShell`:** Fixed `240px` sidebar (collapsible inside Studio while retaining logo and navigation access) and `64px` top header.
   - **Fixed Sidebar Order (3 Groups):**
     1. *Workspace:* Dashboard, Workflows, Executions, Analytics, Approvals
     2. *Resources:* Templates, Integrations, Custom Nodes, Credentials
     3. *Management:* Team, Settings, Billing & Usage
   - **Sub-view Placement:** Execution logs live inside `/w/:slug/executions/:runId`; audit logs live inside `/w/:slug/settings` (Audit Log tab). Neither is a standalone sidebar item.
   - **No Fabricated Claims or Metrics:** No `100+ integrations`, no fake `Time Saved` unless user sets a minutes/run baseline (labelled estimate), no fake `Online/Away/Offline` presence dots (use persisted `lastActiveAt`), and no hardcoded `₹1,199` / `$19` prices outside DB-configured plans approved by the owner.

3. **Pending Owner / Commercial Decisions (Must Be Confirmed Before Production Phases):**
   - **Phase 09:** External developer app credentials for Gmail (Google Cloud OAuth verification), Slack App, GitHub OAuth App, Google Sheets scopes, Notion OAuth integration, Discord Bot/Webhook test server.
   - **Phase 15:** Billing provider selection (**Stripe** vs. **Razorpay**) based on merchant eligibility, currency, and recurring payment methods; final plan prices and retention policy durations; production domain, hosting, and KMS key provider.

---

## 2. Phase Breakdown Overview

| Phase | Title | Dependency Group (Sec. 14) | Primary Gate | Spec |
|---|---|---|---|---|
| **01** | Monorepo Foundation, Contracts, Infra & Health Gates | Foundation | Clean `pnpm` build, Mongo replica set + Redis live health checks | [phase-01.md](file:///d:/Top%205%20projects/FlowMate/docs/phases/phase-01.md) |
| **02** | Public Website & Design System Foundations | Public UI & Auth (Part 1) | `/` `/features` `/pricing` `/docs` accessible, accurate, responsive | [phase-02.md](file:///d:/Top%205%20projects/FlowMate/docs/phases/phase-02.md) |
| **03** | Identity, Authentication, Sessions & OAuth | Public UI & Auth (Part 2) | Argon2id, rotating cookies, CSRF, OAuth PKCE, A01/A02 pass | [phase-03.md](file:///d:/Top%205%20projects/FlowMate/docs/phases/phase-03.md) |
| **04** | Multi-Tenant Workspaces, Onboarding & Shared AppShell | Tenancy & Shell | Transactional workspace, invites, shared `AppShell`, A03/A04 pass | [phase-04.md](file:///d:/Top%205%20projects/FlowMate/docs/phases/phase-04.md) |
| **05** | Node Registry, Graph Contract & Workflow Persistence | Workflow Persistence (Part 1) | Kahn DAG validation, revision 409, immutable publish, W01–W04 pass | [phase-05.md](file:///d:/Top%205%20projects/FlowMate/docs/phases/phase-05.md) |
| **06** | Visual Workflow Studio & Version Diff UI | Workflow Persistence (Part 2) | React Flow canvas, dynamic inspector, autosave, version diff/restore | [phase-06.md](file:///d:/Top%205%20projects/FlowMate/docs/phases/phase-06.md) |
| **07** | Durable Runtime Engine, Outbox, Worker & Manual Runs | Runtime Foundation | Outbox->BullMQ->Worker lease/fence, logic nodes, W05/R02 pass | [phase-07.md](file:///d:/Top%205%20projects/FlowMate/docs/phases/phase-07.md) |
| **08** | Encrypted Credentials, Outbound Security & Core Triggers/Adapters | Triggers & Integrations (Part 1) | AES-GCM vault, SSRF guard, Webhook/Schedule/HTTP/Mongo, R01/I02/I03 pass | [phase-08.md](file:///d:/Top%205%20projects/FlowMate/docs/phases/phase-08.md) |
| **09** | External OAuth & Provider Integrations | Triggers & Integrations (Part 2) | Gmail, Slack, GitHub, Sheets, Notion, Discord real test-account smoke tests (I01) | [phase-09.md](file:///d:/Top%205%20projects/FlowMate/docs/phases/phase-09.md) |
| **10** | Real-Time Execution Centre, Sockets & Analytics Dashboard | Execution Centre & Realtime | Socket.IO sequence replay, live run timeline/logs, Analytics/CSV, R07/D01 pass | [phase-10.md](file:///d:/Top%205%20projects/FlowMate/docs/phases/phase-10.md) |
| **11** | Reliability, Recovery, Reconciliation & Simulation Sandbox | Reliability | Retry matrix, DLQ, cancel, effect ledger, checkpoint resume, simulation, R03–R08 | [phase-11.md](file:///d:/Top%205%20projects/FlowMate/docs/phases/phase-11.md) |
| **12** | Human-in-the-Loop Approvals & Live Notifications | Approvals & Notifications | Durable wait node, atomic CAS decision, expiry resume, P01 pass | [phase-12.md](file:///d:/Top%205%20projects/FlowMate/docs/phases/phase-12.md) |
| **13** | Templates Marketplace & Declarative Custom Nodes | Templates & Custom Nodes | Secret-stripped template import, safe declarative HTTP custom nodes, I04/I05 pass | [phase-13.md](file:///d:/Top%205%20projects/FlowMate/docs/phases/phase-13.md) |
| **14** | Enterprise Security Hardening, MFA, RBAC, Audit & Governance | Team/Settings Hardening | TOTP MFA, full RBAC matrix, redacted export, reauth workspace delete, S01 pass | [phase-14.md](file:///d:/Top%205%20projects/FlowMate/docs/phases/phase-14.md) |
| **15** | Billing, Usage Metering, Quotas, Load Testing & Release | Billing & Release | Atomic quota reservation, sandbox webhooks, k6 L01, backup drill, Sec. 15 E2E demo | [phase-15.md](file:///d:/Top%205%20projects/FlowMate/docs/phases/phase-15.md) |

---

## 3. Dependency Graph

```mermaid
flowchart TD
    P01["Phase 01: Monorepo, Contracts & Infra"] --> P02["Phase 02: Public UI & Design Tokens"]
    P01 --> P03["Phase 03: Identity, Auth & OAuth"]
    P02 --> P04["Phase 04: Tenancy, Onboarding & AppShell"]
    P03 --> P04
    P04 --> P05["Phase 05: Node Registry & Workflow CRUD"]
    P05 --> P06["Phase 06: Visual Workflow Studio & Versions"]
    P05 --> P07["Phase 07: Durable Runtime, Outbox & Worker"]
    P07 --> P08["Phase 08: Credentials Vault, Webhook, Schedule, HTTP, Mongo"]
    P08 --> P09["Phase 09: External Provider OAuth & Adapters"]
    P07 --> P10["Phase 10: Execution Centre, Socket.IO & Analytics"]
    P06 --> P10
    P08 --> P10
    P08 --> P11["Phase 11: Reliability, Reconciliation, Resume & Simulation"]
    P10 --> P11
    P09 --> P11
    P10 --> P12["Phase 12: Approvals & Notifications"]
    P11 --> P12
    P06 --> P13["Phase 13: Templates & Declarative Custom Nodes"]
    P08 --> P13
    P04 --> P14["Phase 14: Security Hardening, MFA, RBAC & Audit"]
    P12 --> P14
    P13 --> P14
    P10 --> P15["Phase 15: Billing, Quotas, Load Tests & Release"]
    P11 --> P15
    P14 --> P15
```

---

## 4. Blueprint Feature-to-Phase Traceability Matrix

| Blueprint Section / Feature | Assigned Phase(s) | Verification Gate / Matrix ID |
|---|---|---|
| Monorepo (`apps/*`, `packages/*`), TypeScript, Zod, OpenAPI, Pino, Mongo RS, Redis | Phase 01 | Health `/live` & `/ready`, clean build |
| Public Website (`/`, `/features`, `/pricing`, `/docs`), white-and-emerald design tokens | Phase 02 | Playwright public routes & contrast check |
| Auth (`register`, `login`, `refresh` rotation, Argon2id, CSRF, email verify/reset, Google/GitHub PKCE) | Phase 03 | A01, A02 |
| Workspaces, memberships, invitations, onboarding flow, canonical `AppShell` | Phase 04 | A03, A04 |
| Node Registry (`packages/nodes`), Kahn DAG validation, restricted `{{nodes...}}` expressions, Workflow CRUD/Publish/Activate/Pause | Phase 05 | W01, W02, W03, W04 |
| React Flow Studio, undo/redo, minimap, dynamic inspector, autosave conflict modal, Version Diff/Restore | Phase 06 | Studio Playwright E2E |
| DAG State Machine, bounded `foreach` & `join`, Logic nodes (`validate`, `transform`, `condition`, `delay`), Transactional Outbox, BullMQ Worker, Lease/Fencing | Phase 07 | W05, R02 |
| AES-GCM Envelope Encryption, Secrets Vault, SSRF-hardened HTTP, Scoped MongoDB CRUD, Signed Webhooks, IANA/DST Schedule Triggers | Phase 08 | R01, I02, I03 |
| Gmail, Slack, GitHub, Google Sheets, Notion, Discord adapters + OAuth token refresh locks | Phase 09 | I01, I02 (real test-account smoke) |
| Socket.IO + Redis adapter, monotonic sequence gap replay, Execution Centre, Logs, Dashboard, Analytics & CSV Export | Phase 10 | R07, D01 |
| Retry classifier, DLQ, Cancel w/ AbortSignal, Effect Intent Ledger, Uncertain Effect Reconciliation, Checkpoint Resume, Simulation Sandbox | Phase 11 | R03, R04, R05, R06, R08 |
| Approval wait node, atomic CAS decision, deadline expiry resume, Notifications | Phase 12 | P01 |
| Templates (secret stripping, import, favorites), Declarative Custom Nodes (fixture test, publish, host allowlist) | Phase 13 | I04, I05 |
| TOTP MFA + recovery codes, Full RBAC matrix, Ownership transfer, Audit logs, Redacted Export, Reauth Workspace Delete | Phase 14 | S01 + Security suite |
| Plans, Usage Ledger, Atomic Quota Reservation, Hosted Sandbox Billing (Stripe/Razorpay), OTel, k6 Load Test, Backup Drill, Section 15 Live Demo | Phase 15 | B01, B02, B03, L01 + Full E2E |

---

## 5. Global Phase Exit Protocol (Mandatory for Every Phase)

Before advancing from Phase $N$ to Phase $N+1$:
1. Run `pnpm lint`, `pnpm typecheck`, `pnpm test` (unit), `pnpm test:integration` (real Mongo RS + Redis), `pnpm build`.
2. Run phase-relevant Newman/Postman assertions and Playwright E2E checks.
3. Update `docs/openapi.yaml` and `docs/postman/` for all endpoints added in the phase.
4. Record actual terminal outputs, test evidence, and any unresolved external blockers; stop for user review.
