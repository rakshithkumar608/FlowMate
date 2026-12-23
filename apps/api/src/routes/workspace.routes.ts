import { RequestHandler, Router } from 'express';
import type { ServerEnv } from '@flowmate/config';
import { NotificationController } from '../controllers/notification.controller.js';
import { TeamController } from '../controllers/team.controller.js';
import { WorkspaceController } from '../controllers/workspace.controller.js';
import { createCsrfMiddleware } from '../middleware/csrf.js';
import { requireCapability } from '../middleware/requireCapability.js';

export function createWorkspaceRouter(deps: {
  env: ServerEnv;
  authenticate: RequestHandler;
  resolveWorkspace: RequestHandler;
  workspaceController: WorkspaceController;
  teamController: TeamController;
  notificationController: NotificationController;
}): Router {
  const router = Router();
  const csrf = createCsrfMiddleware(deps.env.corsOriginsList);

  router.post('/invitations/accept', deps.authenticate, csrf, deps.teamController.acceptInvitation);

  router.get('/workspaces', deps.authenticate, deps.workspaceController.list);
  // Register /check-slug BEFORE /:wid so Express does not treat it as a workspace ID
  router.get('/workspaces/check-slug', deps.authenticate, deps.workspaceController.checkSlug);
  router.post('/workspaces', deps.authenticate, csrf, deps.workspaceController.create);

  const wsRouter = Router({ mergeParams: true });
  wsRouter.use(deps.authenticate, deps.resolveWorkspace);

  wsRouter.get('/', deps.workspaceController.getOne);
  wsRouter.patch(
    '/settings',
    csrf,
    requireCapability('team:manage'),
    deps.workspaceController.updateSettings,
  );
  wsRouter.get('/search', deps.workspaceController.search);

  wsRouter.get('/members', deps.teamController.listMembers);
  wsRouter.patch(
    '/members/:id',
    csrf,
    requireCapability('team:manage'),
    deps.teamController.updateMember,
  );
  wsRouter.delete(
    '/members/:id',
    csrf,
    requireCapability('team:manage'),
    deps.teamController.removeMember,
  );

  wsRouter.get('/invitations', deps.teamController.listInvitations);
  wsRouter.post(
    '/invitations',
    csrf,
    requireCapability('team:manage'),
    deps.teamController.createInvitation,
  );
  wsRouter.post(
    '/invitations/:id/resend',
    csrf,
    requireCapability('team:manage'),
    deps.teamController.resendInvitation,
  );
  wsRouter.delete(
    '/invitations/:id',
    csrf,
    requireCapability('team:manage'),
    deps.teamController.revokeInvitation,
  );

  wsRouter.get('/notifications', deps.notificationController.list);
  wsRouter.patch('/notifications/:id', csrf, deps.notificationController.markRead);
  wsRouter.post('/notifications/read-all', csrf, deps.notificationController.markAllRead);

  router.use('/workspaces/:wid', wsRouter);
  return router;
}
