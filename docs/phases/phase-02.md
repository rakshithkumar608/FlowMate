# Phase 02 — Public Website & Design System Foundations

## 1. Phase Objectives & Prerequisites
- **Objective:** Build the FlowMate design system component library (`Button`, `Card`, `Badge`, `Input`, `Dialog`, `Toast`, `Logo`), public marketing navigation & footer, and the four public pages (`/`, `/features`, `/pricing`, `/docs`) adhering strictly to the white-and-emerald palette and Blueprint rule of publishing only actual/planned-transparent capabilities without fabricated customer numbers or `100+ integrations` claims.
- **Prerequisites:** Phase 01 completed and verified (`apps/web`, Tailwind design tokens, API proxy, MongoDB migrations).

## 2. Dependencies on Previous and Upcoming Phases
- **Depends on:** Phase 01.
- **Feeds into:**
  - **Phase 03** (reuses FlowMate `Logo`, `Button`, `Input`, `Card`, form validation primitives on `/login`, `/register`).
  - **Phase 04** (reuses core UI primitives and design tokens inside `AppShell`).
  - **Phase 15** (updates `/pricing` dynamically from DB `plans` configured with final owner pricing/provider).

## 3. Technologies & Packages Required
- **Frontend (`apps/web`):** `lucide-react`, `class-variance-authority`, `@radix-ui/react-dialog`, `@radix-ui/react-dropdown-menu`, `@radix-ui/react-tabs`, `@radix-ui/react-slot` (via shadcn/ui components), `cmdk` (for `Ctrl+K` Docs search).
- **Testing:** `@playwright/test`, `@axe-core/playwright` (accessibility & contrast validation).

## 4. Exact Files & Folders to Create or Modify
- **Modify `packages/contracts/`:**
  - `src/plans.ts` (public `PlanCatalogDto`), `src/docs.ts` (`DocArticleDto`)
- **Create `apps/web/src/components/ui/`:**
  - `button.tsx`, `card.tsx`, `badge.tsx`, `input.tsx`, `dialog.tsx`, `tabs.tsx`, `skeleton.tsx`, `alert.tsx`
- **Create `apps/web/src/components/brand/`:**
  - `flowmate-logo.tsx` (green `#059669` rounded square with white connected-node SVG mark)
  - `public-navbar.tsx`, `public-footer.tsx`
- **Create `apps/web/src/features/public/`:**
  - `hero-workflow-preview.tsx` (clearly labelled interactive **Demo Preview** matching `Landing.png` Client Enquiry Automation graph, no fake live workspace metrics)
  - `demo-tour-modal.tsx` (interactive walkthrough modal of the Client Enquiry Automation scenario)
  - `pricing-grid.tsx` (Monthly/Yearly toggle consuming `/api/v1/plans` with transparent "Preview / Pending Owner Pricing" notice if plans are in preview mode)
  - `docs-shell.tsx` (3-column docs layout matching `Docs.png`: left sidebar, center article, right "On this page" TOC + `Ctrl+K` search modal; **excludes** unimplemented `flowmate-cli` snippet from `Docs.png`)
  - `docs-content.ts` (structured versioned documentation covering Quick Start, Workflows, Triggers, Actions, Logic, Execution Recovery, REST API v1, Webhooks, Security)
- **Create `apps/web/src/app/(public)/`:**
  - `layout.tsx`, `page.tsx` (`/`), `features/page.tsx` (`/features`), `pricing/page.tsx` (`/pricing`), `docs/page.tsx` (`/docs`), `docs/[slug]/page.tsx` (`/docs/:slug`)
- **Create/Modify `apps/api/`:**
  - `src/collections/plans.seed.ts` & `scripts/migrations/0002_seed_public_plans.ts` (idempotent configurable plan seed)
  - `src/routes/public.routes.ts` (`GET /api/v1/plans`, `GET /api/v1/capabilities`)
- **Modify `docs/openapi.yaml`** & `docs/postman/FlowMate.postman_collection.json`.

## 5. Frontend Screens & Component Requirements
- **Design System Adherence (`refimages/Landing.png`, `Features.png`, `pricing.png`, `Docs.png`):**
  - Strictly `#FFFFFF` cards (`12px` radius, `1px solid #E2E8F0`), `#F8FAFC` page background, `#059669` emerald primary CTA buttons (`8px` radius), `#D1FAE5` active pills.
  - **Conflict Overrides Applied:**
    - Do **NOT** display `"100+ integrations"` or `"100+ apps"`. List actual supported initial integrations (`Webhook`, `Schedule`, `HTTP Request`, `MongoDB`, `Gmail`, `Slack`, `GitHub`, `Google Sheets`, `Notion`, `Discord`).
    - Do **NOT** display `"flowmate-cli"` install instructions in `/docs` since CLI is not in scope.
    - Label the hero Studio widget and template previews clearly as `"Interactive Demo Preview"`.
    - Do **NOT** hardcode `"$19 / ₹1,199"` prices in frontend components; render from `GET /api/v1/plans` (with an explicit `"Sandbox / Configurable Plan"` badge until owner finalizes pricing).
- **Page States:** Loading skeletons for `/pricing` plan fetch, error fallback with retry button, empty state for docs search with zero matches.
- **Accessibility:** Keyboard navigable navbar dropdowns, `Ctrl+K` docs search dialog with focus trap, WCAG AA color contrast (`#059669` on `#FFFFFF` / `#FFFFFF` on `#047857` or `#059669` checked via axe-core).

## 6. Backend Services & Business Logic
- `PlansService.listPublicPlans()`: Queries `plans` collection sorted by `sortOrder`, returns active public tiers with explicit `limits` (`maxWorkflows`, `maxMonthlyRuns`, `maxMembers`, `maxConcurrentRuns`) and `priceMinor` / `currency` / `isPricingFinalized`.
- `CapabilitiesService.getPublicCapabilities()`: Returns versioned list of available integrations and core platform features derived from `@flowmate/nodes` metadata (never hardcoded marketing fluff).

## 7. Database Schemas, Indexes & Migrations
- **Collection `plans`:**
  - Fields: `_id`, `code` (`"free" | "pro" | "team"`), `name`, `description`, `priceMonthlyMinor` (`int`), `priceYearlyMinor` (`int`), `currency` (`"USD" | "INR"`), `isPricingFinalized` (`boolean`), `limits`: `{ maxWorkflows, maxMonthlyRuns, maxMembers, maxConcurrentRuns, retentionDays }`, `features` (`string[]`), `isPublic` (`boolean`), `sortOrder` (`int`), `createdAt`, `updatedAt`.
  - Indexes: `{ code: 1 }` (`unique: true`), `{ isPublic: 1, sortOrder: 1 }`.
- **Migration `0002_seed_public_plans.ts`:** Creates indexes and upserts initial `free` (`priceMonthlyMinor: 0`, `maxWorkflows: 5`, `maxMonthlyRuns: 100`), `pro`, and `team` configurable plan records with `isPricingFinalized: false` until owner approval.

## 8. API Endpoints with Request & Response Schemas
- `GET /api/v1/plans`
  - **200 OK:** `{ "data": [{ "code": "free", "name": "Free", "priceMonthlyMinor": 0, "priceYearlyMinor": 0, "currency": "USD", "isPricingFinalized": false, "limits": { "maxWorkflows": 5, "maxMonthlyRuns": 100, "maxMembers": 1, "maxConcurrentRuns": 2 }, "features": [...] }], "meta": { "requestId": "..." } }`
- `GET /api/v1/capabilities`
  - **200 OK:** `{ "data": { "integrations": [...], "nodeCategories": ["trigger", "action", "logic", "approval"] }, "meta": { "requestId": "..." } }`

## 9. Authentication & Authorization Requirements
- Public endpoints (`GET /api/v1/plans`, `GET /api/v1/capabilities`) require no authentication and return zero tenant-specific or secret fields.
- Docs rendering uses static structured React/MDX components (no `dangerouslySetInnerHTML` on unescaped user strings).

## 10. Real-Time Event Requirements
- None in Phase 02.

## 11. Error Handling, Security & Rollback Requirements
- **Error Handling:** If `GET /api/v1/plans` fails on `/pricing`, render clean error card with Retry action without crashing SSR.
- **Security:** CSP-friendly inline SVGs, `rel="noopener noreferrer"` on external footer links, rate-limiting on public API endpoints (`120 req/min/IP`).
- **Rollback Strategy:** Revert public routes/components and drop `plans` seed if needed.

## 12. Unit, Integration, API & End-to-End Testing
- **Unit (`vitest`):** `PlansService` DTO mapping & minor-unit currency formatting helper tests; docs search filter tests.
- **Integration (`supertest`):** `GET /api/v1/plans` returns seeded plans from MongoDB; `GET /api/v1/capabilities` matches package registry.
- **E2E (`playwright`):**
  - Navigate `/`, `/features`, `/pricing`, `/docs` at `1440x900` and `390x844`.
  - Verify hero demo preview badge `"Demo Preview"` is visible.
  - Toggle Monthly/Yearly on `/pricing` and confirm values update from API response.
  - Open `Ctrl+K` search in `/docs` and jump to an article.
  - Run `@axe-core/playwright` scan with zero critical/serious violations.

## 13. Postman Testing Instructions
1. Run Postman folder `02 - Public Catalog`.
2. Assert `GET {{baseUrl}}/plans` returns `200`, `data` is non-empty array containing `code === "free"`, and schema validates against `PlanCatalogDto`.
3. Assert `GET {{baseUrl}}/capabilities` returns `200` and lists core integration types without `100+` marketing placeholders.

## 14. Terminal Commands & Expected Results
```powershell
pnpm db:migrate
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration
pnpm test:e2e -- tests/e2e/public.spec.ts
pnpm build
```
- **Expected Results:** Migration `0002_seed_public_plans` succeeds; all public route Playwright tests and axe accessibility scans pass; Next.js production build completes cleanly.

## 15. Acceptance Criteria & Completion Checklist
- [ ] FlowMate SVG logo, shared public navbar, footer, and shadcn/ui white-and-emerald tokens implemented.
- [ ] `/`, `/features`, `/pricing`, `/docs` rendered cleanly with loading/empty/error states.
- [ ] No fabricated `"100+ integrations"`, `"flowmate-cli"`, or hardcoded final prices.
- [ ] `/pricing` reads live configurable plans from MongoDB via `/api/v1/plans`.
- [ ] Accessibility (`axe-core`) and responsive Playwright checks pass.
