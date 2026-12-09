# Phase 03 — Identity, Authentication, Sessions & OAuth

## 1. Phase Objectives & Prerequisites
- **Objective:** Implement complete, production-hardened user authentication: email/password registration with normalized unique email and Argon2id hashing, email verification tokens, login with short-lived access session & rotating refresh tokens stored hashed in HttpOnly Secure SameSite cookies with replay-detection family revocation, CSRF protection, password reset (invalidating active sessions), session management UI/API, and Google + GitHub OAuth2 (Authorization Code + PKCE, `state` & `nonce` validation, verified account linking).
- **Prerequisites:** Phase 01 (Mongo RS, Redis, Express, Next.js proxy) and Phase 02 (design tokens & UI form components).

## 2. Dependencies on Previous and Upcoming Phases
- **Depends on:** Phase 01, Phase 02.
- **Feeds into:**
  - **Phase 04** (authenticates workspace creation, onboarding, invitations, and `AppShell`).
  - **Phase 14** (extends auth with TOTP MFA and recovery codes).

## 3. Technologies & Packages Required
- **Backend (`apps/api`):** `argon2` (Argon2id), `jsonwebtoken` or `jose` (short-lived signed access JWT or opaque HMAC session token), `nodemailer` (SMTP sandbox e.g. Mailpit/Ethereal/Resend sandbox for verification & reset emails), `arctic` or native `fetch` + `crypto` (OAuth2 Authorization Code + PKCE for Google & GitHub), `cookie-parser`, `express-rate-limit` + `rate-limit-redis`.
- **Frontend (`apps/web`):** `react-hook-form`, `@hookform/resolvers`, `zod`.

## 4. Exact Files & Folders to Create or Modify
- **Create/Modify `packages/contracts/`:**
  - `src/auth.ts` (`RegisterRequest`, `LoginRequest`, `ForgotPasswordRequest`, `ResetPasswordRequest`, `VerifyEmailRequest`, `UserProfileDto`, `SessionDto`)
- **Create `apps/api/src/`:**
  - `repositories/user.repo.ts`, `repositories/session.repo.ts`, `repositories/authToken.repo.ts`, `repositories/oauthAccount.repo.ts`
  - `services/auth.service.ts`, `services/token.service.ts`, `services/email.service.ts`, `services/oauth.service.ts`
  - `middleware/authenticate.ts`, `middleware/csrf.ts`, `middleware/rateLimiter.ts`
  - `controllers/auth.controller.ts`, `routes/auth.routes.ts`
  - `scripts/migrations/0003_auth_collections.ts`
- **Create `apps/web/src/`:**
  - `features/auth/auth-context.tsx`, `features/auth/csrf.ts`, `features/auth/oauth-buttons.tsx`
  - `app/(auth)/layout.tsx`, `app/(auth)/login/page.tsx`, `app/(auth)/register/page.tsx`, `app/(auth)/forgot-password/page.tsx`, `app/(auth)/reset-password/page.tsx`, `app/(auth)/verify-email/page.tsx`, `app/(auth)/auth/callback/page.tsx`
- **Modify `docs/openapi.yaml`** & `docs/postman/FlowMate.postman_collection.json`.

## 5. Frontend Screens & Component Requirements
- **`/login` (`refimages/login.png`):** Split card layout — Email, Password (show/hide toggle), Remember me (adjusts refresh TTL within policy), Forgot password link, Sign In button, divider `"Or continue with"`, Google & GitHub buttons (disabled with tooltip if provider env keys unconfigured), Sign up link. Right panel: clean FlowMate workflow illustration + truthful feature bullets (no `"100+ apps"`).
- **`/register` (`refimages/Registration.png`):** Full Name, Work Email, Password + Confirm Password (strength hints), Terms & Privacy consent checkbox (`required`), Create Account button, Google/GitHub buttons, Log in link.
- **`/verify-email`:** Consumes `?token=` query param, shows verifying spinner -> verified success CTA (redirect to `/onboarding/welcome` or `/login`) or expired/invalid state with Resend Verification form.
- **`/forgot-password` & `/reset-password`:** Generic confirmation message (`"If an account exists, a reset link was sent"`) to prevent enumeration; reset form validates new password and shows confirmation.
- **`/auth/callback`:** Handles OAuth completion or error query params, redirects to `/onboarding/welcome` (if no workspaces) or last authorized workspace `/w/:slug/dashboard`.

## 6. Backend Services & Business Logic
- **Password Security:** Normalize email (`email.trim().toLowerCase()`). Hash passwords with `argon2.argon2id` (`memoryCost: 65536`, `timeCost: 3`, `parallelism: 1`). Enforce minimum 10-character password policy.
- **Session & Refresh Token Rotation:**
  - On login/verify, create a `session` with `familyId`, `tokenHash = sha256(refreshToken)`, `userAgent`, `ipHash`, `expiresAt`, `lastActiveAt`.
  - Set two `HttpOnly`, `SameSite=Lax` (`Secure` in production) cookies: `fm_access` (15m JWT/signed session) and `fm_refresh` (7d or 30d if rememberMe). Plus readable `fm_csrf` token cookie paired with `X-CSRF-Token` header for state-changing requests.
  - `POST /auth/refresh`: Looks up `sha256(fm_refresh)`. If token was already rotated (`revokedAt != null`), **replay detected** -> revoke entire `familyId` immediately and return `401 TOKEN_REUSE_DETECTED`. Otherwise issue new `fm_access` + new `fm_refresh` atomically.
- **Email Verification & Password Reset:** Store SHA-256 hash of 32-byte random token in `authTokens` with `purpose` (`"email_verify" | "password_reset"`) and `expiresAt`. Password reset runs inside a MongoDB transaction: updates `passwordHash`, marks token consumed, and revokes **all** sessions for `userId`.
- **OAuth2 (Google & GitHub):**
  - `GET /auth/oauth/:provider/start`: Generates random `state`, `nonce`, and PKCE `code_verifier`, stores hashed/signed short-lived cookie/Redis record (`5m` TTL), redirects to provider.
  - `GET /auth/oauth/:provider/callback`: Validates `state`, exchanges code with `code_verifier`, verifies Google ID token `nonce` and `email_verified === true` (or GitHub verified primary email). Only links to an existing local account automatically if provider email is verified; otherwise requires explicit confirmation or creates new user.

## 7. Database Schemas, Indexes & Migrations
- **`users`:** `_id`, `email` (`string`), `emailNormalized` (`string`), `passwordHash` (`string | null`), `name` (`string`), `avatarUrl` (`string | null`), `verifiedAt` (`Date | null`), `status` (`"active" | "suspended"`), `lastActiveAt` (`Date`), `preferences` (`{ timezone, dateFormat, language }`), `createdAt`, `updatedAt`.
  - Index: `{ emailNormalized: 1 }` (`unique: true`).
- **`sessions`:** `_id`, `userId` (`ObjectId`), `familyId` (`string`), `tokenHash` (`string`), `previousTokenHash` (`string | null`), `revokedAt` (`Date | null`), `revokedReason` (`string | null`), `userAgent` (`string`), `ipAddress` (`string`), `lastActiveAt` (`Date`), `expiresAt` (`Date`), `createdAt`.
  - Indexes: `{ tokenHash: 1 }` (`unique: true`), `{ userId: 1, revokedAt: 1 }`, `{ familyId: 1 }`, `{ expiresAt: 1 }` (`expireAfterSeconds: 0`).
- **`authTokens`:** `_id`, `userId` (`ObjectId`), `hash` (`string`), `purpose` (`"email_verify" | "password_reset"`), `usedAt` (`Date | null`), `expiresAt` (`Date`), `createdAt`.
  - Indexes: `{ hash: 1 }` (`unique: true`), `{ expiresAt: 1 }` (`expireAfterSeconds: 0`).
- **`oauthAccounts`:** `_id`, `userId` (`ObjectId`), `provider` (`"google" | "github"`), `subject` (`string`), `email` (`string`), `createdAt`, `updatedAt`.
  - Indexes: `{ provider: 1, subject: 1 }` (`unique: true`), `{ userId: 1 }`.

## 8. API Endpoints with Request & Response Schemas
- `POST /api/v1/auth/register` -> `{ name, email, password, acceptTerms }` -> `201 { data: { user: UserProfileDto, verificationRequired: true } }` (or `409 EMAIL_EXISTS` / generic controlled conflict per policy, `422` validation error).
- `POST /api/v1/auth/login` -> `{ email, password, rememberMe? }` -> `200 { data: { user: UserProfileDto } }` + `Set-Cookie` (`fm_access`, `fm_refresh`, `fm_csrf`).
- `POST /api/v1/auth/refresh` -> (cookies) -> `200 { data: { refreshed: true } }` + rotated cookies.
- `POST /api/v1/auth/logout` -> `204 No Content` (revokes current session & clears cookies).
- `POST /api/v1/auth/verify-email` -> `{ token }` -> `200 { data: { verified: true } }`.
- `POST /api/v1/auth/resend-verification` -> `{ email }` -> `200 { data: { sent: true } }` (rate-limited).
- `POST /api/v1/auth/forgot-password` -> `{ email }` -> `200 { data: { sent: true } }` (always 200 for valid email format).
- `POST /api/v1/auth/reset-password` -> `{ token, newPassword }` -> `200 { data: { reset: true } }`.
- `GET /api/v1/auth/me` -> `200 { data: { user: UserProfileDto } }`.
- `GET /api/v1/auth/sessions` -> `200 { data: SessionDto[] }`.
- `DELETE /api/v1/auth/sessions/:id` -> `204 No Content` (ownership verified).
- `GET /api/v1/auth/oauth/:provider/start` -> `302 Redirect`.
- `GET /api/v1/auth/oauth/:provider/callback` -> `302 Redirect` to `/auth/callback`.

## 9. Authentication & Authorization Requirements
- Middleware `authenticate` verifies `fm_access` cookie and `user.status === "active"`. Unverified emails cannot complete login (or are routed cleanly to verification prompt).
- Middleware `csrfProtection` checks `Origin`/`Referer` allowlist + double-submit `X-CSRF-Token === fm_csrf` on all cookie-authenticated `POST`/`PUT`/`PATCH`/`DELETE` routes (except external signed webhooks).
- Explicit `expiresAt > new Date()` and `revokedAt === null` checks in queries (never rely on asynchronous MongoDB TTL alone).

## 10. Real-Time Event Requirements
- None yet (session cookie authentication for Socket.IO added in Phase 10).

## 11. Error Handling, Security & Rollback Requirements
- Rate limits: `10 req / 15m` on `/login`, `/forgot-password`, `/resend-verification`; `5 req / 15m` on `/register`.
- Never return `passwordHash`, `tokenHash`, or raw auth tokens in responses or logs.
- **Rollback Strategy:** Disable auth routes, clear auth cookies, revert migration `0003_auth_collections`.

## 12. Unit, Integration, API & End-to-End Testing
- **Unit (`vitest`):** Argon2id hash/verify, email normalization, token SHA-256 hashing, CSRF validation, OAuth `state`/`nonce` validation.
- **Integration (`supertest` + real Mongo RS + Redis + Mailpit/SMTP stub):**
  - **A01:** Valid register -> `201`, DB has `passwordHash` not plaintext; duplicate email -> `409`; invalid email/short password -> `422`.
  - **A02:** Wrong password -> `401`; expired session -> `401`; refresh rotation issues new cookie and invalidates old; replaying old refresh token revokes whole `familyId` (`401`).
  - Password reset invalidates all existing sessions; missing CSRF header -> `403`.
- **E2E (`playwright`):** Register -> extract verification token from test SMTP inbox -> verify email -> login -> refresh page (session persists) -> logout -> login with wrong password shows error alert.

## 13. Postman Testing Instructions
1. Enable Postman cookie jar (`fm_access`, `fm_refresh`, `fm_csrf`) and set a Pre-request Script reading `fm_csrf` cookie into `X-CSRF-Token` header for mutations.
2. Run folder `03 - Auth`: Register test user -> verify via captured test token -> Login (`200`) -> `GET /auth/me` (`200`) -> `POST /auth/refresh` (`200`, assert cookie changed) -> replay old cookie (`401`) -> re-login -> Logout (`204`).

## 14. Terminal Commands & Expected Results
```powershell
pnpm db:migrate
pnpm lint
pnpm typecheck
pnpm test
pnpm test:integration -- auth.integration.test.ts
pnpm test:e2e -- tests/e2e/auth.spec.ts
pnpm exec newman run docs/postman/FlowMate.postman_collection.json -e docs/postman/local.postman_environment.json --folder "03 - Auth"
```
- **Expected Results:** A01 & A02 matrices pass 100%; CSRF and refresh-replay tests pass; Playwright registration/verification/login flow succeeds.

## 15. Acceptance Criteria & Completion Checklist
- [ ] Argon2id password hashing and normalized unique email enforced.
- [ ] Rotating refresh tokens + family replay revocation verified.
- [ ] CSRF protection & rate limits active on all auth mutations.
- [ ] Email verification and password reset end-to-end flows work with real SMTP sandbox.
- [ ] Google & GitHub OAuth2 PKCE + state/nonce implemented cleanly (or gracefully disabled when credentials absent).
- [ ] A01 & A02 integration + Postman + Playwright tests pass.
