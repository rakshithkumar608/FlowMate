import { NextFunction, Request, Response } from 'express';
import { ObjectId } from 'mongodb';
import { AppError } from './errorHandler.js';
import { MembershipDocument, MembershipRepository } from '../repositories/membership.repo.js';
import { WorkspaceDocument, WorkspaceRepository } from '../repositories/workspace.repo.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      tenant?: {
        workspace: WorkspaceDocument;
        membership: MembershipDocument;
      };
    }
  }
}

export function createResolveWorkspaceMiddleware(
  workspaceRepo: WorkspaceRepository,
  membershipRepo: MembershipRepository,
) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) {
        throw new AppError(401, 'UNAUTHORIZED', 'Authentication required.');
      }
      const wid = typeof req.params.wid === 'string' ? req.params.wid : '';
      if (!wid) {
        throw new AppError(404, 'WORKSPACE_NOT_FOUND', 'Workspace not found.');
      }

      const workspace = await workspaceRepo.findByIdOrSlug(wid);
      if (!workspace) {
        throw new AppError(404, 'WORKSPACE_NOT_FOUND', 'Workspace not found.');
      }

      const membership = await membershipRepo.findByWorkspaceAndUser(
        workspace._id,
        new ObjectId(req.auth.userId),
      );
      if (!membership) {
        // Deliberately 404 to prevent leaking tenant existence across accounts
        throw new AppError(404, 'WORKSPACE_NOT_FOUND', 'Workspace not found.');
      }

      req.tenant = { workspace, membership };
      next();
    } catch (err) {
      next(err);
    }
  };
}
