import { NextFunction, Request, Response } from 'express';
import { ObjectId } from 'mongodb';
import {
  createWorkspaceRequestSchema,
  updateWorkspaceSettingsRequestSchema,
  workspaceSlugSchema,
} from '@flowmate/contracts';
import { AppError } from '../middleware/errorHandler.js';
import { SearchService } from '../services/search.service.js';
import { WorkspaceService } from '../services/workspace.service.js';

export class WorkspaceController {
  constructor(
    private readonly workspaceService: WorkspaceService,
    private readonly searchService: SearchService,
  ) { }

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.workspaceService.listForUser(new ObjectId(req.auth!.userId));
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  checkSlug = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const raw = typeof req.query.slug === 'string' ? req.query.slug : '';
      const parsed = workspaceSlugSchema.safeParse(raw);
      if (!parsed.success) {
        res.status(200).json({
          data: {
            available: false,
            reason: parsed.error.issues[0]?.message ?? 'Invalid slug',
          },
          meta: { requestId: req.requestId },
        });
        return;
      }
      const available = await this.workspaceService.isSlugAvailable(parsed.data);
      res.status(200).json({
        data: { available, slug: parsed.data },
        meta: { requestId: req.requestId },
      });
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = createWorkspaceRequestSchema.parse(req.body);
      const data = await this.workspaceService.createWorkspace(
        new ObjectId(req.auth!.userId),
        payload,
      );
      res.status(201).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  getOne = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.tenant) throw new AppError(404, 'WORKSPACE_NOT_FOUND', 'Workspace not found.');
      const data = await this.workspaceService.toWorkspaceDto(
        req.tenant.workspace,
        req.tenant.membership,
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  updateSettings = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = updateWorkspaceSettingsRequestSchema.parse(req.body);
      const data = await this.workspaceService.updateSettings(
        req.tenant!.workspace,
        req.tenant!.membership,
        new ObjectId(req.auth!.userId),
        payload,
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const data = await this.searchService.searchWorkspace(
        req.tenant!.workspace._id,
        req.tenant!.workspace.slug,
        q,
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };
}
