import { NextFunction, Request, Response } from 'express';
import { ObjectId } from 'mongodb';
import {
  activateWorkflowRequestSchema,
  createWorkflowRequestSchema,
  draftSaveRequestSchema,
  publishWorkflowRequestSchema,
  triggerTypeSchema,
  updateWorkflowMetaRequestSchema,
  validateWorkflowRequestSchema,
  workflowLifecycleSchema,
} from '@flowmate/contracts';
import { WorkflowService } from '../services/workflow.service.js';

export class WorkflowController {
  constructor(private readonly workflowService: WorkflowService) {}

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const statusParsed = workflowLifecycleSchema.safeParse(req.query.status);
      const triggerParsed = triggerTypeSchema.safeParse(req.query.trigger);
      const sortRaw = req.query.sort;
      const sort = sortRaw === 'name' || sortRaw === 'createdAt' ? sortRaw : 'updatedAt';
      const limit = req.query.limit ? Number(req.query.limit) : undefined;
      const result = await this.workflowService.list(req.tenant!.workspace._id, {
        status: statusParsed.success ? statusParsed.data : undefined,
        trigger: triggerParsed.success ? triggerParsed.data : undefined,
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        sort,
        cursor: typeof req.query.cursor === 'string' ? req.query.cursor : undefined,
        limit: Number.isFinite(limit) ? limit : undefined,
      });
      res.status(200).json({
        data: result.items,
        meta: {
          requestId: req.requestId,
          nextCursor: result.nextCursor,
          counts: result.counts,
        },
      });
    } catch (err) {
      next(err);
    }
  };

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = createWorkflowRequestSchema.parse(req.body);
      const data = await this.workflowService.create(
        req.tenant!.workspace._id,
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
      const data = await this.workflowService.getById(
        req.tenant!.workspace._id,
        String(req.params.id ?? ''),
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  updateMeta = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = updateWorkflowMetaRequestSchema.parse(req.body);
      const data = await this.workflowService.updateMeta(
        req.tenant!.workspace._id,
        new ObjectId(req.auth!.userId),
        String(req.params.id ?? ''),
        payload,
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.workflowService.delete(
        req.tenant!.workspace._id,
        new ObjectId(req.auth!.userId),
        String(req.params.id ?? ''),
      );
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };

  saveDraft = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = draftSaveRequestSchema.parse(req.body);
      const data = await this.workflowService.saveDraft(
        req.tenant!.workspace._id,
        String(req.params.id ?? ''),
        payload.expectedRevision,
        payload.graph,
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  validate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = validateWorkflowRequestSchema.parse(req.body ?? {});
      const result = await this.workflowService.validate(
        req.tenant!.workspace._id,
        String(req.params.id ?? ''),
        payload.graph,
      );
      if (!result.valid) {
        res.status(422).json({
          error: {
            code: 'VALIDATION_FAILED',
            message: 'Workflow graph failed validation.',
            details: result.issues,
            requestId: req.requestId,
          },
        });
        return;
      }
      res.status(200).json({
        data: { valid: true, warnings: result.warnings },
        meta: { requestId: req.requestId },
      });
    } catch (err) {
      next(err);
    }
  };

  publish = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = publishWorkflowRequestSchema.parse(req.body);
      const data = await this.workflowService.publish(
        req.tenant!.workspace._id,
        new ObjectId(req.auth!.userId),
        String(req.params.id ?? ''),
        payload.expectedRevision,
      );
      res.status(201).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  activate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = activateWorkflowRequestSchema.parse(req.body);
      const data = await this.workflowService.activate(
        req.tenant!.workspace._id,
        new ObjectId(req.auth!.userId),
        String(req.params.id ?? ''),
        payload.versionId,
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  pause = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.workflowService.pause(
        req.tenant!.workspace._id,
        new ObjectId(req.auth!.userId),
        String(req.params.id ?? ''),
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  archive = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.workflowService.archive(
        req.tenant!.workspace._id,
        new ObjectId(req.auth!.userId),
        String(req.params.id ?? ''),
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  duplicate = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.workflowService.duplicate(
        req.tenant!.workspace._id,
        new ObjectId(req.auth!.userId),
        String(req.params.id ?? ''),
      );
      res.status(201).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  listVersions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.workflowService.listVersions(
        req.tenant!.workspace._id,
        String(req.params.id ?? ''),
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  getVersion = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.workflowService.getVersion(
        req.tenant!.workspace._id,
        String(req.params.id ?? ''),
        Number(req.params.version),
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };

  restoreVersion = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const data = await this.workflowService.restoreVersion(
        req.tenant!.workspace._id,
        new ObjectId(req.auth!.userId),
        String(req.params.id ?? ''),
        Number(req.params.version),
      );
      res.status(200).json({ data, meta: { requestId: req.requestId } });
    } catch (err) {
      next(err);
    }
  };
}
