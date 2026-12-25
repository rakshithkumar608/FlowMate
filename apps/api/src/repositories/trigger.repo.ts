import { randomBytes } from 'node:crypto';
import { ClientSession, Db, ObjectId } from 'mongodb';
import type { TriggerType } from '@flowmate/contracts';
import { TenantDocument, TenantRepository } from './tenant.base.js';

export interface TriggerDocument extends TenantDocument {
  _id: ObjectId;
  workspaceId: ObjectId;
  workflowId: ObjectId;
  versionId: ObjectId;
  type: TriggerType;
  enabled: boolean;
  publicId: string | null;
  secretRef: string | null;
  schedule: { cron: string; timezone: string; missedRunPolicy: 'skip' | 'run_once' } | null;
  nextFireAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class TriggerRepository extends TenantRepository<TriggerDocument> {
  constructor(db: Db) {
    super(db, 'triggers');
  }

  async upsertForActivation(
    input: {
      workspaceId: ObjectId;
      workflowId: ObjectId;
      versionId: ObjectId;
      type: TriggerType;
      schedule: TriggerDocument['schedule'];
    },
    session?: ClientSession,
  ): Promise<TriggerDocument> {
    this.assertWorkspaceId(input.workspaceId);
    const now = new Date();
    const existing = await this.col.findOne(
      this.scopedFilter(input.workspaceId, { workflowId: input.workflowId }),
      { session },
    );

    const publicId =
      input.type === 'webhook'
        ? (existing?.publicId ?? `wh_${randomBytes(16).toString('base64url')}`)
        : null;

    if (existing) {
      const updated = await this.col.findOneAndUpdate(
        this.scopedFilter(input.workspaceId, { _id: existing._id }),
        {
          $set: {
            versionId: input.versionId,
            type: input.type,
            enabled: true,
            publicId,
            schedule: input.schedule,
            updatedAt: now,
          },
        },
        { returnDocument: 'after', session },
      );
      return updated!;
    }

    const doc: TriggerDocument = {
      _id: new ObjectId(),
      workspaceId: input.workspaceId,
      workflowId: input.workflowId,
      versionId: input.versionId,
      type: input.type,
      enabled: true,
      publicId,
      secretRef: null,
      schedule: input.schedule,
      nextFireAt: null,
      createdAt: now,
      updatedAt: now,
    };
    await this.col.insertOne(doc, { session });
    return doc;
  }

  async disableForWorkflow(
    workspaceId: ObjectId,
    workflowId: ObjectId,
    session?: ClientSession,
  ): Promise<void> {
    await this.col.updateMany(
      this.scopedFilter(workspaceId, { workflowId }),
      { $set: { enabled: false, updatedAt: new Date() } },
      { session },
    );
  }
}
