<div align="center">

# FlowMate

### Visual Workflow Automation & Reliable Execution

**Build. Automate. Execute. Recover.**

![Status](https://img.shields.io/badge/Status-In_Development-D29922?style=flat-square)
[![License: MIT](https://img.shields.io/badge/License-MIT-059669?style=flat-square)](LICENSE)
![Stack](https://img.shields.io/badge/Stack-MENN-059669?style=flat-square)

[Features](#planned-capabilities) · [Architecture](#architecture) · [Technology Stack](#technology-stack) · [Getting Started](#getting-started) · [License](#license)

</div>

---

FlowMate is a proposed multi-tenant workflow automation platform built with MongoDB, Express, Next.js and Node.js. Its focus is visual automation, inspectable execution and safe failure recovery.

> Status: Planning / pre-implementation. UI mockups and engineering specifications are available; runtime features are not yet implemented.

## Planned capabilities

- Visual workflow studio with versioned triggers, actions and logic nodes.
- Manual, scheduled and webhook execution; durable checkpoints, retries and recovery.
- Live execution monitoring, redacted logs and analytics.
- Provider integrations, encrypted credentials, reusable templates and declarative custom nodes.
- Human approvals, workspace roles, invitations and audit history.
- Usage metering, quotas and subscription management.

## Architecture

```mermaid
flowchart TD
  Web[Next.js web] --> API[Express API]
  API --> DB[(MongoDB)]
  DB --> Outbox[Outbox dispatcher]
  Outbox --> Queue[Redis / BullMQ]
  Queue --> Worker[Node.js worker]
  Worker --> Providers[External services]
  Worker --> DB
  DB --> Events[Event publisher]
  Events --> Socket[Socket.IO]
  Socket --> Web
```

## Technology stack

### Frontend

![Frontend](https://skillicons.dev/icons?i=nextjs,react,ts,tailwind&theme=light)

### Backend

![Backend](https://skillicons.dev/icons?i=nodejs,express&theme=light)

### Database & infrastructure

![Database & infrastructure](https://skillicons.dev/icons?i=mongodb,redis&theme=light)

### Development & testing

![Development & testing](https://skillicons.dev/icons?i=pnpm,githubactions,postman,git&theme=light)

### Workflow & real-time

![React Flow](https://img.shields.io/badge/React%20Flow-334155?style=flat-square) ![BullMQ](https://img.shields.io/badge/BullMQ-334155?style=flat-square) ![Socket.IO](https://img.shields.io/badge/Socket.IO-334155?style=flat-square) ![Zod](https://img.shields.io/badge/Zod-334155?style=flat-square) ![shadcn/ui](https://img.shields.io/badge/shadcn%2Fui-334155?style=flat-square)

### Testing

![Playwright](https://img.shields.io/badge/Playwright-334155?style=flat-square) ![Newman](https://img.shields.io/badge/Newman-334155?style=flat-square)

| Layer | Technology |
|---|---|
| Web | Next.js, TypeScript, Tailwind, shadcn/ui, React Flow |
| API | Express, Node.js, Zod |
| Storage | MongoDB replica set, object storage |
| Runtime | Redis, BullMQ, custom graph engine |
| Live updates | Socket.IO |
| Testing | Unit, integration, Postman/Newman, Playwright |
| Repository | pnpm workspaces, GitHub Actions |

## Repository layout (planned)

```text
apps/web
apps/api
apps/worker
packages/contracts
packages/engine
packages/nodes
packages/config
tests/e2e
docs/phases
docs/ui-references
infra
scripts
```

## Getting started

Currently, clone your repository and read `docs/FlowMate_Blueprint.md` (or the blueprint at its existing location). Review the UI references and generate the implementation phases before scaffolding the applications.

After the foundation phase, install a supported Node.js LTS release, pnpm, Git, MongoDB replica set and BullMQ-compatible Redis. Windows users may use managed MongoDB and Redis without Docker. Copy `.env.example` to `.env` and configure local secrets. Never commit `.env`.

The following commands are **planned**, not available until the corresponding scripts are implemented:

```sh
pnpm install
pnpm db:migrate
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm test:e2e
pnpm build
```

## Engineering rules

Use actual APIs and persisted data. Mock data is restricted to labelled demonstrations, simulations and tests. Enforce workspace authorization on every request and subscription. Never expose credentials in client bundles or logs. Pin published workflow versions and preserve execution history. Test provider integrations with authorized test accounts before enabling production use.

## Testing

Each phase must include positive and negative API cases, authorization tests, persistence checks and relevant UI tests. Test retry, duplicate events, worker interruption, approval races and quota enforcement. Postman collections and OpenAPI contracts will be added during implementation. CI must not be treated as proof of functionality before application tests exist.

## Documentation

See the product blueprint, [roadmap](ROADMAP.md), [contribution guide](CONTRIBUTING.md) and [security policy](SECURITY.md).

## License

FlowMate is licensed under the [MIT License](LICENSE).
