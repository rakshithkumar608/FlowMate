import { RequestHandler, Router } from 'express';
import type { ServerEnv } from '@flowmate/config';
import type { Redis } from 'ioredis';
import { AuthController } from '../controllers/auth.controller.js';
import { createAuthRateLimiters } from '../middleware/rateLimiter.js';
import { createCsrfMiddleware } from '../middleware/csrf.js';

export function createAuthRouter(
  controller: AuthController,
  authenticate: RequestHandler,
  env: ServerEnv,
  redis?: Redis,
): Router {
  const router = Router();
  const csrf = createCsrfMiddleware(env.corsOriginsList);
  const { registerLimiter, loginOrRecoveryLimiter } = createAuthRateLimiters(redis);

  router.get('/capabilities', controller.capabilities);

  router.post('/register', registerLimiter, controller.register);
  router.post('/verify-email', loginOrRecoveryLimiter, controller.verifyEmail);
  router.post('/resend-verification', loginOrRecoveryLimiter, controller.resendVerification);
  router.post('/login', loginOrRecoveryLimiter, controller.login);
  router.post('/forgot-password', loginOrRecoveryLimiter, controller.forgotPassword);
  router.post('/reset-password', loginOrRecoveryLimiter, controller.resetPassword);

  // Cookie-authenticated mutations strictly enforce CSRF origin + double-submit token
  router.post('/refresh', csrf, controller.refresh);
  router.post('/logout', csrf, authenticate, controller.logout);
  router.get('/me', authenticate, controller.me);
  router.get('/sessions', authenticate, controller.listSessions);
  router.delete('/sessions/:id', csrf, authenticate, controller.revokeSession);

  router.get('/oauth/:provider/start', controller.oauthStart);
  router.get('/oauth/:provider/callback', controller.oauthCallback);

  return router;
}
