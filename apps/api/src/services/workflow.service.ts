import { createHash } from 'node:crypto';
import { MongoClient, ObjectId } from 'mongodb';
import type {
  CreateWorkflowRequest,
  TriggerType,
  UpdateWorkflowMetaRequest,
  WorkflowCountsDto,
  WorkflowDto,
  WorkflowGraph,
  WorkflowLifecycle,
  WorkflowSettings,
  WorkflowSummaryDto,
  WorkflowVersionDto,
} from '@flowmate/contracts';
import { validateWorkflowGraph } from '@flowmate/engine';
import { getBuiltInNodeRegistryMap } from '@flowmate/nodes';
import { AppError } from '../middleware/errorHandler.js';
import { AuditRepository } from '../repositories/audit.repo.js';
import { TriggerRepository } from '../repositories/trigger.repo.js';
import {
  toWorkflowDto,
  toWorkflowSummaryDto,
  WorkflowRepository,
} from '../repositories/workflow.repo.js';
import {
  toWorkflowVersionDto,
  WorkflowVersionRepository,
} from '../repositories/workflowVersion.repo.js';

const DEFAULT_SETTINGS: WorkflowSettings = {
  timeoutMs: 300_000,
  maxRetries: 3,
  retryDelayMs: 10_000,
  stopOnFailure: false,
};

function buildInitialGraph(initialTrigger?: TriggerType): WorkflowGraph {
  if (!initialTrigger) {
    return { nodes: [], edges: [] };
  }
  const spec = getBuiltInNodeRegistryMap().get(initialTrigger);
  return {
    nodes: [
      {
        id: 'trigger_1',
        type: initialTrigger,
        version: 1,
        label: spec?.name ?? 'Trigger',
        position: { x: 160, y: 180 },
        config: { ...(spec?.defaultConfig ?? {}) },
      },
    ],
    edges: [],
  };
}

function computeChecksum(graph: WorkflowGraph): string {
  return createHash('sha256').update(JSON.stringify(graph)).digest('hex');
}

export class WorkflowService {
  constructor(
    private readonly mongoClient: MongoClient,
    private readonly workflowRepo: WorkflowRepository,
    private readonly versionRepo: WorkflowVersionRepository,
    private readonly triggerRepo: TriggerRepository,
    private readonly auditRepo: AuditRepository,
  ) {}

  async list(
    workspaceId: ObjectId,
    opts: {
      status?: WorkflowLifecycle;
      trigger?: TriggerType;
      q?: string;
      sort?: 'updatedAt' | 'name' | 'createdAt';
      cursor?: string;
      limit?: number;
    },
  ): Promise<{ items: WorkflowSummaryDto[]; nextCursor: string | null; counts: WorkflowCountsDto }> {
    const [{ items, nextCursor }, counts] = await Promise.all([
      this.workflowRepo.list(workspaceId, opts),
      this.workflowRepo.getCounts(workspaceId),
    ]);
    return {
      items: items.map(toWorkflowSummaryDto),
      nextCursor,
      counts,
    };
  }

  async create(
    workspaceId: ObjectId,
    actorId: ObjectId,
    input: CreateWorkflowRequest,
  ): Promise<WorkflowDto> {
    const doc = await this.workflowRepo.create({
      workspaceId,
      name: input.name,
      description: input.description,
      draftGraph: buildInitialGraph(input.initialTrigger),
      settings: DEFAULT_SETTINGS,
      ownerId: actorId,
    });
    await this.auditRepo.record({
      workspaceId,
      actorId,
      action: 'workflow.created',
      targetType: 'workflow',
      targetId: doc._id.toHexString(),
    });
    return toWorkflowDto(doc);
  }

  async getById(workspaceId: ObjectId, rawId: string): Promise<WorkflowDto> {
    if (!ObjectId.isValid(rawId)) {
      throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    }
    const doc = await this.workflowRepo.findByIdInWorkspace(workspaceId, new ObjectId(rawId));
    if (!doc) throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    return toWorkflowDto(doc);
  }

  async updateMeta(
    workspaceId: ObjectId,
    actorId: ObjectId,
    rawId: string,
    input: UpdateWorkflowMetaRequest,
  ): Promise<WorkflowDto> {
    if (!ObjectId.isValid(rawId)) {
      throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    }
    const id = new ObjectId(rawId);
    const existing = await this.workflowRepo.findByIdInWorkspace(workspaceId, id);
    if (!existing) throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');

    const updated = await this.workflowRepo.updateMeta(workspaceId, id, {
      name: input.name,
      description: input.description,
      settings: input.settings ? { ...existing.settings, ...input.settings } : undefined,
    });
    await this.auditRepo.record({
      workspaceId,
      actorId,
      action: 'workflow.updated',
      targetType: 'workflow',
      targetId: rawId,
    });
    return toWorkflowDto(updated!);
  }

  async delete(workspaceId: ObjectId, actorId: ObjectId, rawId: string): Promise<void> {
    if (!ObjectId.isValid(rawId)) {
      throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    }
    const id = new ObjectId(rawId);
    const existing = await this.workflowRepo.findByIdInWorkspace(workspaceId, id);
    if (!existing) throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    if (existing.lifecycle === 'active') {
      throw new AppError(
        409,
        'WORKFLOW_ACTIVE',
        'Pause or archive an active workflow before deleting it.',
      );
    }

    await this.workflowRepo.softDelete(workspaceId, id);
    await this.triggerRepo.disableForWorkflow(workspaceId, id);
    await this.auditRepo.record({
      workspaceId,
      actorId,
      action: 'workflow.deleted',
      targetType: 'workflow',
      targetId: rawId,
    });
  }

  async saveDraft(
    workspaceId: ObjectId,
    rawId: string,
    expectedRevision: number,
    graph: WorkflowGraph,
  ): Promise<{ revision: number }> {
    if (!ObjectId.isValid(rawId)) {
      throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    }
    const id = new ObjectId(rawId);
    const updated = await this.workflowRepo.saveDraftAtomically(
      workspaceId,
      id,
      expectedRevision,
      graph,
    );
    if (!updated) {
      const current = await this.workflowRepo.findByIdInWorkspace(workspaceId, id);
      if (!current) throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
      throw new AppError(
        409,
        'REVISION_CONFLICT',
        `Draft revision conflict. Current server revision is ${current.revision}.`,
        { currentRevision: current.revision },
      );
    }
    return { revision: updated.revision };
  }

  async validate(workspaceId: ObjectId, rawId: string, overrideGraph?: WorkflowGraph) {
    if (!ObjectId.isValid(rawId)) {
      throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    }
    const existing = await this.workflowRepo.findByIdInWorkspace(
      workspaceId,
      new ObjectId(rawId),
    );
    if (!existing) throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');

    const graph = overrideGraph ?? existing.draftGraph;
    return validateWorkflowGraph(graph, getBuiltInNodeRegistryMap());
  }

  async publish(
    workspaceId: ObjectId,
    actorId: ObjectId,
    rawId: string,
    expectedRevision: number,
  ): Promise<WorkflowVersionDto> {
    if (!ObjectId.isValid(rawId)) {
      throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    }
    const id = new ObjectId(rawId);
    const existing = await this.workflowRepo.findByIdInWorkspace(workspaceId, id);
    if (!existing) throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    if (existing.revision !== expectedRevision) {
      throw new AppError(
        409,
        'REVISION_CONFLICT',
        `Draft revision conflict. Current server revision is ${existing.revision}.`,
        { currentRevision: existing.revision },
      );
    }

    const validation = validateWorkflowGraph(existing.draftGraph, getBuiltInNodeRegistryMap());
    if (!validation.valid) {
      throw new AppError(422, 'VALIDATION_FAILED', 'Workflow graph failed validation.', {
        issues: validation.issues,
      });
    }

    const session = this.mongoClient.startSession();
    let createdVersion!: WorkflowVersionDto;
    try {
      await session.withTransaction(async () => {
        const incremented = await this.workflowRepo.incrementLatestVersion(
          workspaceId,
          id,
          expectedRevision,
          session,
        );
        if (!incremented) {
          throw new AppError(409, 'REVISION_CONFLICT', 'Draft changed during publish.');
        }

        const versionDoc = await this.versionRepo.create(
          {
            workspaceId,
            workflowId: id,
            version: incremented.latestVersion,
            graph: incremented.draftGraph,
            checksum: computeChecksum(incremented.draftGraph),
            publisherId: actorId,
          },
          session,
        );

        await this.auditRepo.record(
          {
            workspaceId,
            actorId,
            action: 'workflow.published',
            targetType: 'workflow',
            targetId: rawId,
            metadata: { version: versionDoc.version, checksum: versionDoc.checksum },
          },
          session,
        );

        createdVersion = toWorkflowVersionDto(versionDoc);
      });
    } finally {
      await session.endSession();
    }

    return createdVersion;
  }

  async activate(
    workspaceId: ObjectId,
    actorId: ObjectId,
    rawId: string,
    rawVersionId: string,
  ): Promise<WorkflowDto> {
    if (!ObjectId.isValid(rawId) || !ObjectId.isValid(rawVersionId)) {
      throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow or version not found.');
    }
    const id = new ObjectId(rawId);
    const versionId = new ObjectId(rawVersionId);
    const session = this.mongoClient.startSession();
    let updatedDto!: WorkflowDto;

    try {
      await session.withTransaction(async () => {
        const version = await this.versionRepo.findByIdInWorkflow(
          workspaceId,
          id,
          versionId,
          session,
        );
        if (!version) {
          throw new AppError(404, 'VERSION_NOT_FOUND', 'Workflow version not found.');
        }

        const triggerNode = version.graph.nodes.find(
          (n) => n.type === 'manual' || n.type === 'webhook' || n.type === 'schedule',
        );
        const triggerType = (triggerNode?.type as TriggerType | undefined) ?? 'manual';
        const schedule =
          triggerType === 'schedule'
            ? {
                cron: String(triggerNode?.config?.cron ?? ''),
                timezone: String(triggerNode?.config?.timezone ?? 'UTC'),
                missedRunPolicy:
                  triggerNode?.config?.missedRunPolicy === 'run_once'
                    ? ('run_once' as const)
                    : ('skip' as const),
              }
            : null;

        await this.triggerRepo.upsertForActivation(
          {
            workspaceId,
            workflowId: id,
            versionId: version._id,
            type: triggerType,
            schedule,
          },
          session,
        );

        const updated = await this.workflowRepo.setLifecycle(
          workspaceId,
          id,
          { lifecycle: 'active', activeVersionId: version._id },
          session,
        );
        if (!updated) throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');

        await this.auditRepo.record(
          {
            workspaceId,
            actorId,
            action: 'workflow.activated',
            targetType: 'workflow',
            targetId: rawId,
            metadata: { version: version.version },
          },
          session,
        );

        updatedDto = toWorkflowDto(updated);
      });
    } finally {
      await session.endSession();
    }

    return updatedDto;
  }

  async pause(workspaceId: ObjectId, actorId: ObjectId, rawId: string): Promise<WorkflowDto> {
    if (!ObjectId.isValid(rawId)) {
      throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    }
    const id = new ObjectId(rawId);
    const session = this.mongoClient.startSession();
    let updatedDto!: WorkflowDto;
    try {
      await session.withTransaction(async () => {
        const updated = await this.workflowRepo.setLifecycle(
          workspaceId,
          id,
          { lifecycle: 'paused' },
          session,
        );
        if (!updated) throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
        await this.triggerRepo.disableForWorkflow(workspaceId, id, session);
        await this.auditRepo.record(
          {
            workspaceId,
            actorId,
            action: 'workflow.paused',
            targetType: 'workflow',
            targetId: rawId,
          },
          session,
        );
        updatedDto = toWorkflowDto(updated);
      });
    } finally {
      await session.endSession();
    }
    return updatedDto;
  }

  async archive(workspaceId: ObjectId, actorId: ObjectId, rawId: string): Promise<WorkflowDto> {
    if (!ObjectId.isValid(rawId)) {
      throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    }
    const id = new ObjectId(rawId);
    const session = this.mongoClient.startSession();
    let updatedDto!: WorkflowDto;
    try {
      await session.withTransaction(async () => {
        const updated = await this.workflowRepo.setLifecycle(
          workspaceId,
          id,
          { lifecycle: 'archived', activeVersionId: null },
          session,
        );
        if (!updated) throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
        await this.triggerRepo.disableForWorkflow(workspaceId, id, session);
        await this.auditRepo.record(
          {
            workspaceId,
            actorId,
            action: 'workflow.archived',
            targetType: 'workflow',
            targetId: rawId,
          },
          session,
        );
        updatedDto = toWorkflowDto(updated);
      });
    } finally {
      await session.endSession();
    }
    return updatedDto;
  }

  async duplicate(workspaceId: ObjectId, actorId: ObjectId, rawId: string): Promise<WorkflowDto> {
    if (!ObjectId.isValid(rawId)) {
      throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    }
    const source = await this.workflowRepo.findByIdInWorkspace(workspaceId, new ObjectId(rawId));
    if (!source) throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');

    const copy = await this.workflowRepo.create({
      workspaceId,
      name: `${source.name} (Copy)`,
      description: source.description,
      draftGraph: source.draftGraph,
      settings: source.settings,
      ownerId: actorId,
    });
    await this.auditRepo.record({
      workspaceId,
      actorId,
      action: 'workflow.duplicated',
      targetType: 'workflow',
      targetId: copy._id.toHexString(),
      metadata: { sourceWorkflowId: rawId },
    });
    return toWorkflowDto(copy);
  }

  async listVersions(workspaceId: ObjectId, rawId: string): Promise<WorkflowVersionDto[]> {
    if (!ObjectId.isValid(rawId)) {
      throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    }
    const docs = await this.versionRepo.listByWorkflow(workspaceId, new ObjectId(rawId));
    return docs.map(toWorkflowVersionDto);
  }

  async getVersion(
    workspaceId: ObjectId,
    rawId: string,
    versionNum: number,
  ): Promise<WorkflowVersionDto> {
    if (!ObjectId.isValid(rawId)) {
      throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    }
    const doc = await this.versionRepo.findByNumber(workspaceId, new ObjectId(rawId), versionNum);
    if (!doc) throw new AppError(404, 'VERSION_NOT_FOUND', 'Workflow version not found.');
    return toWorkflowVersionDto(doc);
  }

  async restoreVersion(
    workspaceId: ObjectId,
    actorId: ObjectId,
    rawId: string,
    versionNum: number,
  ): Promise<WorkflowDto> {
    if (!ObjectId.isValid(rawId)) {
      throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    }
    const id = new ObjectId(rawId);
    const [wf, version] = await Promise.all([
      this.workflowRepo.findByIdInWorkspace(workspaceId, id),
      this.versionRepo.findByNumber(workspaceId, id, versionNum),
    ]);
    if (!wf) throw new AppError(404, 'WORKFLOW_NOT_FOUND', 'Workflow not found.');
    if (!version) throw new AppError(404, 'VERSION_NOT_FOUND', 'Workflow version not found.');

    const updated = await this.workflowRepo.saveDraftAtomically(
      workspaceId,
      id,
      wf.revision,
      version.graph,
    );
    if (!updated) throw new AppError(409, 'REVISION_CONFLICT', 'Draft changed during restore.');

    await this.auditRepo.record({
      workspaceId,
      actorId,
      action: 'workflow.version_restored',
      targetType: 'workflow',
      targetId: rawId,
      metadata: { version: versionNum },
    });
    return toWorkflowDto(updated);
  }
}
