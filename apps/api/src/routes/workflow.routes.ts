import { RequestHandler, Router } from 'express';
import type { ServerEnv } from '@flowmate/config';
import { NodeController } from '../controllers/node.controller.js';
import { WorkflowController } from '../controllers/workflow.controller.js';
import { createCsrfMiddleware } from '../middleware/csrf.js';
import { requireCapability } from '../middleware/requireCapability.js';

export function createWorkflowRouter(deps: {
  env: ServerEnv;
  authenticate: RequestHandler;
  resolveWorkspace: RequestHandler;
  nodeController: NodeController;
  workflowController: WorkflowController;
}): Router {
  const router = Router({ mergeParams: true });
  const csrf = createCsrfMiddleware(deps.env.corsOriginsList);

  router.use(deps.authenticate, deps.resolveWorkspace);

  router.get('/nodes', requireCapability('workflow:read'), deps.nodeController.list);
  router.get('/nodes/:type', requireCapability('workflow:read'), deps.nodeController.getOne);

  router.get('/workflows', requireCapability('workflow:read'), deps.workflowController.list);
  router.post(
    '/workflows',
    csrf,
    requireCapability('workflow:write'),
    deps.workflowController.create,
  );
  router.get('/workflows/:id', requireCapability('workflow:read'), deps.workflowController.getOne);
  router.patch(
    '/workflows/:id',
    csrf,
    requireCapability('workflow:write'),
    deps.workflowController.updateMeta,
  );
  router.delete(
    '/workflows/:id',
    csrf,
    requireCapability('workflow:write'),
    deps.workflowController.remove,
  );
  router.put(
    '/workflows/:id/draft',
    csrf,
    requireCapability('workflow:write'),
    deps.workflowController.saveDraft,
  );
  router.post(
    '/workflows/:id/validate',
    csrf,
    requireCapability('workflow:read'),
    deps.workflowController.validate,
  );
  router.post(
    '/workflows/:id/publish',
    csrf,
    requireCapability('workflow:write'),
    deps.workflowController.publish,
  );
  router.post(
    '/workflows/:id/activate',
    csrf,
    requireCapability('workflow:write'),
    deps.workflowController.activate,
  );
  router.post(
    '/workflows/:id/pause',
    csrf,
    requireCapability('workflow:write'),
    deps.workflowController.pause,
  );
  router.post(
    '/workflows/:id/archive',
    csrf,
    requireCapability('workflow:write'),
    deps.workflowController.archive,
  );
  router.post(
    '/workflows/:id/duplicate',
    csrf,
    requireCapability('workflow:write'),
    deps.workflowController.duplicate,
  );
  router.get(
    '/workflows/:id/versions',
    requireCapability('workflow:read'),
    deps.workflowController.listVersions,
  );
  router.get(
    '/workflows/:id/versions/:version',
    requireCapability('workflow:read'),
    deps.workflowController.getVersion,
  );
  router.post(
    '/workflows/:id/versions/:version/restore',
    csrf,
    requireCapability('workflow:write'),
    deps.workflowController.restoreVersion,
  );

  return router;
}
