import { Router } from 'express';
import type { Db, MongoClient } from 'mongodb';
import type { Redis } from 'ioredis';
import type { Logger } from 'pino';
import type { Transporter } from 'nodemailer';
import type { ServerEnv } from '@flowmate/config';
import { AuthController } from '../controllers/auth.controller.js';
import { createAuthenticateMiddleware } from '../middleware/authenticate.js';
import { AuthTokenRepository } from '../repositories/authToken.repo.js';
import { OAuthAccountRepository } from '../repositories/oauthAccount.repo.js';
import { SessionRepository } from '../repositories/session.repo.js';
import { UserRepository } from '../repositories/user.repo.js';
import { AuthService } from '../services/auth.service.js';
import { CapabilitiesService } from '../services/capabilities.service.js';
import { EmailService } from '../services/email.service.js';
import { OAuthService } from '../services/oauth.service.js';
import { PlansService } from '../services/plans.service.js';
import { TokenService } from '../services/token.service.js';
import { createAuthRouter } from './auth.routes.js';
import { createHealthRouter, HealthDependencies } from './health.routes.js';
import { createPublicRouter } from './public.routes.js';

export interface ApiDependencies {
  env: ServerEnv;
  logger: Logger;
  healthDeps: HealthDependencies;
  db: Db;
  mongoClient: MongoClient;
  redisClient?: Redis;
  emailTransport?: Transporter;
}

export function createApiV1Router({
  env,
  logger,
  healthDeps,
  db,
  mongoClient,
  redisClient,
  emailTransport,
}: ApiDependencies): Router {
  const router = Router();
  const plansService = new PlansService(db);
  const capabilitiesService = new CapabilitiesService();

  const userRepo = new UserRepository(db);
  const sessionRepo = new SessionRepository(db);
  const tokenRepo = new AuthTokenRepository(db);
  const oauthRepo = new OAuthAccountRepository(db);

  const tokenService = new TokenService(env.SESSION_SIGNING_KEY);
  const emailService = new EmailService(env, logger, emailTransport);
  const authService = new AuthService(
    mongoClient,
    userRepo,
    sessionRepo,
    tokenRepo,
    tokenService,
    emailService,
  );
  const oauthService = redisClient
    ? new OAuthService(env, redisClient, mongoClient, userRepo, oauthRepo, tokenRepo, authService)
    : undefined;

  const authenticate = createAuthenticateMiddleware(tokenService, sessionRepo, userRepo);
  const authController = new AuthController(env, authService, oauthService);

  router.use('/health', createHealthRouter(healthDeps));
  router.use('/', createPublicRouter(plansService, capabilitiesService));
  router.use('/auth', createAuthRouter(authController, authenticate, env, redisClient));
  return router;
}
