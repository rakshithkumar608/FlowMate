import { Router } from 'express';
import type { Db, MongoClient } from 'mongodb';
import type { Redis } from 'ioredis';
import type { Logger } from 'pino';
import type { Transporter } from 'nodemailer';
import type { ServerEnv } from '@flowmate/config';
import { AuthController } from '../controllers/auth.controller.js';
import { NodeController } from '../controllers/node.controller.js';
import { NotificationController } from '../controllers/notification.controller.js';
import { TeamController } from '../controllers/team.controller.js';
import { WorkflowController } from '../controllers/workflow.controller.js';
import { WorkspaceController } from '../controllers/workspace.controller.js';
import { createAuthenticateMiddleware } from '../middleware/authenticate.js';
import { createResolveWorkspaceMiddleware } from '../middleware/resolveWorkspace.js';
import { AuditRepository } from '../repositories/audit.repo.js';
import { AuthTokenRepository } from '../repositories/authToken.repo.js';
import { InvitationRepository } from '../repositories/invitation.repo.js';
import { MembershipRepository } from '../repositories/membership.repo.js';
import { NotificationRepository } from '../repositories/notification.repo.js';
import { OAuthAccountRepository } from '../repositories/oauthAccount.repo.js';
import { SessionRepository } from '../repositories/session.repo.js';
import { TriggerRepository } from '../repositories/trigger.repo.js';
import { UserRepository } from '../repositories/user.repo.js';
import { WorkflowRepository } from '../repositories/workflow.repo.js';
import { WorkflowVersionRepository } from '../repositories/workflowVersion.repo.js';
import { WorkspaceRepository } from '../repositories/workspace.repo.js';
import { AuthService } from '../services/auth.service.js';
import { CapabilitiesService } from '../services/capabilities.service.js';
import { EmailService } from '../services/email.service.js';
import { InvitationService } from '../services/invitation.service.js';
import { NotificationService } from '../services/notification.service.js';
import { OAuthService } from '../services/oauth.service.js';
import { PlansService } from '../services/plans.service.js';
import { SearchService } from '../services/search.service.js';
import { TokenService } from '../services/token.service.js';
import { WorkflowService } from '../services/workflow.service.js';
import { WorkspaceService } from '../services/workspace.service.js';
import { createAuthRouter } from './auth.routes.js';
import { createHealthRouter, HealthDependencies } from './health.routes.js';
import { createPublicRouter } from './public.routes.js';
import { createWorkflowRouter } from './workflow.routes.js';
import { createWorkspaceRouter } from './workspace.routes.js';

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

  const workspaceRepo = new WorkspaceRepository(db);
  const membershipRepo = new MembershipRepository(db);
  const invitationRepo = new InvitationRepository(db);
  const notificationRepo = new NotificationRepository(db);
  const auditRepo = new AuditRepository(db);

  const workspaceService = new WorkspaceService(
    mongoClient,
    workspaceRepo,
    membershipRepo,
    auditRepo,
  );
  const invitationService = new InvitationService(
    mongoClient,
    workspaceRepo,
    membershipRepo,
    invitationRepo,
    notificationRepo,
    auditRepo,
    userRepo,
    tokenService,
    emailService,
  );
  const notificationService = new NotificationService(notificationRepo);
  const searchService = new SearchService(db);

  const resolveWorkspace = createResolveWorkspaceMiddleware(workspaceRepo, membershipRepo);
  const workspaceController = new WorkspaceController(workspaceService, searchService);
  const teamController = new TeamController(invitationService);
  const notificationController = new NotificationController(notificationService);

  router.use('/health', createHealthRouter(healthDeps));
  router.use('/', createPublicRouter(plansService, capabilitiesService));
  router.use('/auth', createAuthRouter(authController, authenticate, env, redisClient));
  router.use(
    '/',
    createWorkspaceRouter({
      env,
      authenticate,
      resolveWorkspace,
      workspaceController,
      teamController,
      notificationController,
    }),
  );

  const workflowRepo = new WorkflowRepository(db);
  const versionRepo = new WorkflowVersionRepository(db);
  const triggerRepo = new TriggerRepository(db);
  const workflowService = new WorkflowService(
    mongoClient,
    workflowRepo,
    versionRepo,
    triggerRepo,
    auditRepo,
  );
  const nodeController = new NodeController();
  const workflowController = new WorkflowController(workflowService);

  router.use(
    '/workspaces/:wid',
    createWorkflowRouter({
      env,
      authenticate,
      resolveWorkspace,
      nodeController,
      workflowController,
    }),
  );
  return router;
}
