import { ClientSession, Db, ObjectId } from 'mongodb';
import type { WorkflowGraph, WorkflowVersionDto } from '@flowmate/contracts';
import { TenantDocument, TenantRepository } from './tenant.base.js';

export interface WorkflowVersionDocument extends TenantDocument {
  _id: ObjectId;
  workspaceId: ObjectId;
  workflowId: ObjectId;
  version: number;
  graph: WorkflowGraph;
  checksum: string;
  publisherId: ObjectId;
  createdAt: Date;
}

export function toWorkflowVersionDto(doc: WorkflowVersionDocument): WorkflowVersionDto {
  return {
    id: doc._id.toHexString(),
    workflowId: doc.workflowId.toHexString(),
    workspaceId: doc.workspaceId.toHexString(),
    version: doc.version,
    graph: doc.graph,
    checksum: doc.checksum,
    publisherId: doc.publisherId.toHexString(),
    createdAt: doc.createdAt.toISOString(),
  };
}

export class WorkflowVersionRepository extends TenantRepository<WorkflowVersionDocument> {
  constructor(db: Db) {
    super(db, 'workflowVersions');
  }

  async create(
    input: {
      workspaceId: ObjectId;
      workflowId: ObjectId;
      version: number;
      graph: WorkflowGraph;
      checksum: string;
      publisherId: ObjectId;
    },
    session?: ClientSession,
  ): Promise<WorkflowVersionDocument> {
    this.assertWorkspaceId(input.workspaceId);
    const doc: WorkflowVersionDocument = {
      _id: new ObjectId(),
      workspaceId: input.workspaceId,
      workflowId: input.workflowId,
      version: input.version,
      graph: input.graph,
      checksum: input.checksum,
      publisherId: input.publisherId,
      createdAt: new Date(),
    };
    await this.col.insertOne(doc, { session });
    return doc;
  }

  listByWorkflow(workspaceId: ObjectId, workflowId: ObjectId): Promise<WorkflowVersionDocument[]> {
    return this.col
      .find(this.scopedFilter(workspaceId, { workflowId }))
      .sort({ version: -1 })
      .toArray();
  }

  findByIdInWorkflow(
    workspaceId: ObjectId,
    workflowId: ObjectId,
    versionId: ObjectId,
    session?: ClientSession,
  ): Promise<WorkflowVersionDocument | null> {
    return this.col.findOne(this.scopedFilter(workspaceId, { _id: versionId, workflowId }), {
      session,
    });
  }

  findByNumber(
    workspaceId: ObjectId,
    workflowId: ObjectId,
    version: number,
  ): Promise<WorkflowVersionDocument | null> {
    return this.col.findOne(this.scopedFilter(workspaceId, { workflowId, version }));
  }
}
