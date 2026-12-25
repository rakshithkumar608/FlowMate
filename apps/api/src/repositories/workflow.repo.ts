import { ClientSession, Db, Filter, ObjectId, Sort } from 'mongodb';
import type {
  TriggerType,
  WorkflowCountsDto,
  WorkflowDto,
  WorkflowGraph,
  WorkflowLifecycle,
  WorkflowSettings,
  WorkflowSummaryDto,
} from '@flowmate/contracts';
import { TenantDocument, TenantRepository } from './tenant.base.js';

export interface WorkflowDocument extends TenantDocument {
  _id: ObjectId;
  workspaceId: ObjectId;
  name: string;
  description: string;
  lifecycle: WorkflowLifecycle;
  triggerType: TriggerType | null;
  draftGraph: WorkflowGraph;
  revision: number;
  activeVersionId: ObjectId | null;
  latestVersion: number;
  settings: WorkflowSettings;
  ownerId: ObjectId;
  lastRunAt: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export function extractTriggerType(graph: WorkflowGraph): TriggerType | null {
  const triggerNode = graph.nodes.find(
    (n) => n.type === 'manual' || n.type === 'webhook' || n.type === 'schedule',
  );
  return (triggerNode?.type as TriggerType | undefined) ?? null;
}

export function toWorkflowDto(doc: WorkflowDocument): WorkflowDto {
  return {
    id: doc._id.toHexString(),
    workspaceId: doc.workspaceId.toHexString(),
    name: doc.name,
    description: doc.description,
    lifecycle: doc.lifecycle,
    triggerType: doc.triggerType,
    draftGraph: doc.draftGraph,
    revision: doc.revision,
    activeVersionId: doc.activeVersionId ? doc.activeVersionId.toHexString() : null,
    latestVersion: doc.latestVersion,
    settings: doc.settings,
    ownerId: doc.ownerId.toHexString(),
    lastRunAt: doc.lastRunAt ? doc.lastRunAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function toWorkflowSummaryDto(doc: WorkflowDocument): WorkflowSummaryDto {
  return {
    id: doc._id.toHexString(),
    workspaceId: doc.workspaceId.toHexString(),
    name: doc.name,
    description: doc.description,
    lifecycle: doc.lifecycle,
    triggerType: doc.triggerType,
    nodeCount: doc.draftGraph.nodes.length,
    revision: doc.revision,
    activeVersionId: doc.activeVersionId ? doc.activeVersionId.toHexString() : null,
    latestVersion: doc.latestVersion,
    lastRunAt: doc.lastRunAt ? doc.lastRunAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class WorkflowRepository extends TenantRepository<WorkflowDocument> {
  constructor(private readonly db: Db) {
    super(db, 'workflows');
  }

  findByIdInWorkspace(
    workspaceId: ObjectId,
    workflowId: ObjectId,
    session?: ClientSession,
  ): Promise<WorkflowDocument | null> {
    return this.col.findOne(this.scopedFilter(workspaceId, { _id: workflowId, deletedAt: null }), {
      session,
    });
  }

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
  ): Promise<{ items: WorkflowDocument[]; nextCursor: string | null }> {
    const limit = Math.min(Math.max(opts.limit ?? 20, 1), 100);
    const filter: Filter<WorkflowDocument> = this.scopedFilter(workspaceId, { deletedAt: null });

    if (opts.status) filter.lifecycle = opts.status;
    if (opts.trigger) filter.triggerType = opts.trigger;
    if (opts.q?.trim()) {
      const rx = new RegExp(escapeRegex(opts.q.trim()), 'i');
      filter.$or = [{ name: rx }, { description: rx }];
    }

    const skip = opts.cursor && /^\d+$/.test(opts.cursor) ? Number(opts.cursor) : 0;
    const sortSpec: Sort =
      opts.sort === 'name'
        ? { name: 1, _id: 1 }
        : opts.sort === 'createdAt'
          ? { createdAt: -1, _id: -1 }
          : { updatedAt: -1, _id: -1 };

    const docs = await this.col
      .find(filter)
      .sort(sortSpec)
      .skip(skip)
      .limit(limit + 1)
      .toArray();
    const hasMore = docs.length > limit;
    const items = hasMore ? docs.slice(0, limit) : docs;
    return { items, nextCursor: hasMore ? String(skip + limit) : null };
  }

  async getCounts(workspaceId: ObjectId): Promise<WorkflowCountsDto> {
    const base = this.scopedFilter(workspaceId, { deletedAt: null });
    const [active, draft, paused, archived, totalRuns, failedRuns] = await Promise.all([
      this.col.countDocuments({ ...base, lifecycle: 'active' }),
      this.col.countDocuments({ ...base, lifecycle: 'draft' }),
      this.col.countDocuments({ ...base, lifecycle: 'paused' }),
      this.col.countDocuments({ ...base, lifecycle: 'archived' }),
      this.db.collection('executions').countDocuments({ workspaceId }),
      this.db.collection('executions').countDocuments({ workspaceId, status: 'failed' }),
    ]);

    const succeededRuns = Math.max(0, totalRuns - failedRuns);
    const successRatePct = totalRuns > 0 ? Math.round((succeededRuns / totalRuns) * 1000) / 10 : 0;

    return {
      all: active + draft + paused + archived,
      active,
      draft,
      paused,
      archived,
      successRatePct,
      failedRuns,
    };
  }

  async create(
    input: {
      workspaceId: ObjectId;
      name: string;
      description: string;
      draftGraph: WorkflowGraph;
      settings: WorkflowSettings;
      ownerId: ObjectId;
    },
    session?: ClientSession,
  ): Promise<WorkflowDocument> {
    this.assertWorkspaceId(input.workspaceId);
    const now = new Date();
    const doc: WorkflowDocument = {
      _id: new ObjectId(),
      workspaceId: input.workspaceId,
      name: input.name,
      description: input.description,
      lifecycle: 'draft',
      triggerType: extractTriggerType(input.draftGraph),
      draftGraph: input.draftGraph,
      revision: 0,
      activeVersionId: null,
      latestVersion: 0,
      settings: input.settings,
      ownerId: input.ownerId,
      lastRunAt: null,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    await this.col.insertOne(doc, { session });
    return doc;
  }

  updateMeta(
    workspaceId: ObjectId,
    workflowId: ObjectId,
    patch: { name?: string; description?: string; settings?: WorkflowSettings },
    session?: ClientSession,
  ): Promise<WorkflowDocument | null> {
    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (patch.name !== undefined) update.name = patch.name;
    if (patch.description !== undefined) update.description = patch.description;
    if (patch.settings !== undefined) update.settings = patch.settings;

    return this.col.findOneAndUpdate(
      this.scopedFilter(workspaceId, { _id: workflowId, deletedAt: null }),
      { $set: update },
      { returnDocument: 'after', session },
    );
  }

  saveDraftAtomically(
    workspaceId: ObjectId,
    workflowId: ObjectId,
    expectedRevision: number,
    graph: WorkflowGraph,
    session?: ClientSession,
  ): Promise<WorkflowDocument | null> {
    return this.col.findOneAndUpdate(
      this.scopedFilter(workspaceId, {
        _id: workflowId,
        revision: expectedRevision,
        deletedAt: null,
      }),
      {
        $set: {
          draftGraph: graph,
          triggerType: extractTriggerType(graph),
          updatedAt: new Date(),
        },
        $inc: { revision: 1 },
      },
      { returnDocument: 'after', session },
    );
  }

  incrementLatestVersion(
    workspaceId: ObjectId,
    workflowId: ObjectId,
    expectedRevision: number,
    session?: ClientSession,
  ): Promise<WorkflowDocument | null> {
    return this.col.findOneAndUpdate(
      this.scopedFilter(workspaceId, {
        _id: workflowId,
        revision: expectedRevision,
        deletedAt: null,
      }),
      { $inc: { latestVersion: 1 }, $set: { updatedAt: new Date() } },
      { returnDocument: 'after', session },
    );
  }

  setLifecycle(
    workspaceId: ObjectId,
    workflowId: ObjectId,
    patch: { lifecycle: WorkflowLifecycle; activeVersionId?: ObjectId | null },
    session?: ClientSession,
  ): Promise<WorkflowDocument | null> {
    const setObj: Record<string, unknown> = {
      lifecycle: patch.lifecycle,
      updatedAt: new Date(),
    };
    if (patch.activeVersionId !== undefined) setObj.activeVersionId = patch.activeVersionId;

    return this.col.findOneAndUpdate(
      this.scopedFilter(workspaceId, { _id: workflowId, deletedAt: null }),
      { $set: setObj },
      { returnDocument: 'after', session },
    );
  }

  async softDelete(
    workspaceId: ObjectId,
    workflowId: ObjectId,
    session?: ClientSession,
  ): Promise<boolean> {
    const res = await this.col.updateOne(
      this.scopedFilter(workspaceId, { _id: workflowId, deletedAt: null }),
      { $set: { deletedAt: new Date(), updatedAt: new Date() } },
      { session },
    );
    return res.matchedCount > 0;
  }
}
