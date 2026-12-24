<div align="center">

# ⚡ FlowMate

### Deterministic Workflow Automation With Safe Checkpoint Recovery

**Build. Inspect. Fail Safely. Resume Without Duplicates.**

[![Status](https://img.shields.io/badge/Status-Active_Development_(v0.1)-059669?style=flat-square)](ROADMAP.md)
[![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088FF?style=flat-square&logo=githubactions&logoColor=white)](.github/workflows)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-059669?style=flat-square)](LICENSE)

[Why FlowMate](#-why-flowmate) · [Architecture](#-architecture) · [Roadmap](#-roadmap) · [Tech Stack](#-tech-stack) · [Getting Started](#-getting-started) · [Contributing](#-contributing)

</div>

---

**FlowMate** is a multi-tenant workflow automation platform built with **MongoDB, Express, Next.js, and Node.js (MENN)**.

Most automation tools make it easy to build workflows—until a step fails in production. Retrying often re-runs completed steps and causes **duplicate emails, duplicate database inserts, or duplicate alerts**. FlowMate is engineered around one sharp promise:

> **Every workflow version is immutable, every step writes a durable checkpoint, and failed runs resume from the exact failed step—without blindly repeating completed side effects.**

---

## 🎯 Why FlowMate

| Problem in Typical Tools | FlowMate's Approach |
|---|---|
| Retrying a failed run re-executes earlier steps | **Safe Checkpoint Resume** creates a linked recovery run reusing saved step outputs |
| Ambiguous crashes can double-send emails or API calls | **Effect Intent Ledger** marks mid-crash calls as `Uncertain` and requires explicit confirmation before retry |
| Live edits silently break or mutate running workflows | **Immutable `workflowVersions`** with SHA-256 checksums, pinned per run, plus optimistic draft locking (`409`) |
| Messy debugging and silent failures | **Inspectable step timeline** with redacted inputs/outputs, structured error codes, and version diffs |
| Unsafe expressions or arbitrary code in the API | **Restricted tokenizer** (`{{nodes.<id>.output.<path>}}`) — zero `eval`, prototype-pollution blocked |
| Weak tenant isolation | **Mandatory `TenantRepository` scoping**, `404` cross-tenant concealment, RBAC capabilities, ACID transactions |

---

## 🏗 Architecture

```mermaid
flowchart LR
  Web["Next.js Web (apps/web)"] -->|"Same-origin /api/v1"| API["Express API (apps/api)"]
  API -->|"ACID Transactions"| DB[("MongoDB Replica Set")]
  DB --> Outbox["Transactional Outbox"]
  Outbox --> Queue["Redis / BullMQ"]
  Queue --> Worker["Node.js Worker (apps/worker)"]
  Worker --> Providers["External Services"]
  Worker -->|"Checkpoints & Events"| DB
  DB --> Events["Event Publisher"]
  Events --> Socket["Socket.IO"]
  Socket --> Web
```

### Monorepo Layout

```text
FlowMate/
├── apps/
│   ├── web/              # Next.js App Router UI (public site, auth, onboarding, AppShell)
│   ├── api/              # Express REST API (auth, tenancy, RBAC, workflows, webhooks)
│   └── worker/           # Background execution engine, BullMQ processors & outbox dispatcher
├── packages/
│   ├── contracts/        # Shared Zod schemas, DTOs, RBAC matrix & API envelopes
│   ├── config/           # Environment parsing & runtime limits
│   ├── engine/           # DAG validator (Kahn's sort), expression parser & state machine
│   └── nodes/            # Versioned node registry & provider adapters
├── scripts/
│   └── migrations/       # Idempotent MongoDB schema & index migrations (0001–0006+)
├── docs/
│   ├── FlowMate_Blueprint.md
│   ├── openapi.yaml
│   ├── phases/           # Detailed per-phase engineering specs
│   └── postman/          # Importable Postman collection & local environment
└── tests/
    └── e2e/              # Playwright end-to-end & accessibility tests
```

---

## 🗺 Roadmap

FlowMate focuses on shipping a **rock-solid, recoverable execution core first**—pausing billing, marketplaces, and extra integrations until the core loop is unbeatable.

### ✅ Completed Foundation
- **Phase 01 — Monorepo & Infrastructure:** pnpm workspaces, strict TypeScript, ESLint, Vitest, GitHub Actions CI, MongoDB RS + Redis health probes.
- **Phase 02 — Public Site & Design System:** White-and-emerald UI kit, landing page, `/features`, `/pricing`, `/docs`, `/status` backed by real MongoDB plan data.
- **Phase 03 — Identity & Auth:** Argon2id hashing, email verification (auto-login → workspace), rotating refresh cookies with replay-family revocation, CSRF, browser-bound Google/GitHub OAuth PKCE.
- **Phase 04 — Multi-Tenant Workspaces & AppShell:** Transactional workspace creation, slug validation, verified-email invitations, RBAC (`owner`/`admin`/`editor`/`viewer`), notifications, audit log, 4-step onboarding, and canonical 240px/64px `AppShell`.

### 🔨 v0.1 — The Killer Core *(Current Focus)*
- **Phase 05 — Node Registry, DAG Validator & Workflow Persistence** *(Next)*
- **Phase 06 — Visual Workflow Studio (`@xyflow/react`) & Version Diff Viewer**
- **Phase 07 — Durable Runtime Engine, Transactional Outbox & BullMQ Worker**
- **Safe Checkpoint Resume** *(pulled forward from Phase 11)*: inspect failed/uncertain steps, edit input overrides, and resume from the exact node without duplicate effects.

### 🔜 v0.2 — Real Triggers & Core Integrations
- Signed HMAC **Webhook** trigger & **Cron Schedule** trigger
- Encrypted Credentials Vault (AES-GCM envelope encryption)
- Real SSRF-safe **HTTP**, **MongoDB**, **Email / Slack** adapters

### 🚀 v1.0 — Launch & Differentiate
- **Zero-risk Simulation / Dry-Run mode** (zero production side effects)
- **Interactive "Break It & Resume" public sandbox** (try recovery in 20 seconds without signing up)
- **One-command self-hosting** (`docker compose up` alongside Windows no-Docker dev support)
- Git-friendly workflow JSON export/import (visual coordinates separated from logic)

> *Deferred until after v1.0 core launch:* Billing/Stripe/Razorpay, public template marketplace, declarative custom nodes editor, advanced analytics charts, TOTP MFA, and additional OAuth providers (GitHub, Google Sheets, Notion, Discord).

See [ROADMAP.md](ROADMAP.md) for the full checklist.

---

## 🛠 Tech Stack

<p align="left">
  <img src="https://skillicons.dev/icons?i=nextjs,react,ts,tailwind,nodejs,express,mongodb,redis,pnpm,githubactions,postman,git&theme=light" alt="Tech Stack" />
</p>

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, React Flow (`@xyflow/react`), TanStack Query, React Hook Form, `cmdk` |
| **API** | Express, Node.js, Zod, Argon2id, `jose` (JWT), `express-rate-limit` + Redis store, Nodemailer, Pino |
| **Data & Queue** | MongoDB Replica Set (ACID transactions), Redis, BullMQ, Transactional Outbox |
| **Real-Time** | Socket.IO + Redis adapter *(planned in Execution Centre phase)* |
| **Testing & Docs** | Vitest (unit & real Mongo/Redis integration), Supertest, Playwright + Axe, OpenAPI 3.1, Postman |

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** LTS (`>= 20`)
- **pnpm** (`>= 9`)
- **MongoDB Replica Set** (MongoDB Atlas M0 free tier or local replica set — required for ACID transactions)
- **Redis** (local WSL2 `redis-server` on Windows or managed Redis)
- *(Optional)* SMTP credentials for live verification/invitation emails (in `development` mode, links are logged to the `dev:api` terminal if `SMTP_URL` is empty)

### Local Setup

```powershell
# 1. Clone and install dependencies
git clone https://github.com/rakshithkumar608/FlowMate.git
cd FlowMate
pnpm install

# 2. Configure environment variables (never commit .env)
Copy-Item .env.example .env

# 3. On Windows with WSL2 Redis, keep Redis alive in a separate terminal:
wsl -e bash -lc "sudo service redis-server start && redis-cli ping && sleep infinity"

# 4. Run MongoDB migrations
pnpm db:migrate

# 5. Start API (4000), Web (3000), and Worker
pnpm dev
```

### Verification Commands

```powershell
pnpm --filter "./packages/*" build   # Build shared packages
pnpm lint                            # ESLint across all workspace projects
pnpm typecheck                       # Strict TypeScript checks
pnpm test                            # Fast unit tests
pnpm test:integration                # Integration tests against real MongoDB RS + Redis
pnpm build                           # Full production build
```

---

## 🔐 Security & Engineering Rules

- **Zero fake data:** Production UI reads exclusively from real MongoDB/API state; mock data is limited to explicitly labelled demos, simulations, and tests.
- **No secrets in Git:** `.env` is gitignored; credentials and tokens are stored encrypted/hashed server-side and redacted in logs.
- **Honest capabilities:** Unavailable integrations fail closed (`503`) rather than pretending to succeed.
- **Branch protection:** All changes go through feature branches, passing CI, and squash-merged PRs to `main`.

---

## 📚 Documentation

- [Product & Engineering Blueprint](docs/FlowMate_Blueprint.md)
- [Roadmap](ROADMAP.md)
- [Phase Specifications](docs/phases/)
- [OpenAPI 3.1 Contract](docs/openapi.yaml)
- [Postman Collection](docs/postman/FlowMate.postman_collection.json)
- [Contributing Guide](CONTRIBUTING.md)
- [Security Policy](SECURITY.md)

---

## 🤝 Contributing

Contributions follow Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`). See [CONTRIBUTING.md](CONTRIBUTING.md) for branch, testing, and AI contributor attribution rules.

## 📄 License

FlowMate is licensed under the [MIT License](LICENSE).
