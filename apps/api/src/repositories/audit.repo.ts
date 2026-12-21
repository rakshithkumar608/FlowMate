import { ClientSession, Db, ObjectId } from 'mongodb';
import { TenantDocument, TenantRepository } from './tenant.base.js';

export interface AuditEventDocument extends TenantDocument {
  _id: ObjectId;
  workspaceId: ObjectId;
  actorId: ObjectId;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

export class AuditRepository extends TenantRepository<AuditEventDocument> {
  constructor(db: Db) {
    super(db, 'auditEvents');
  }

  async record(
    input: {
      workspaceId: ObjectId;
      actorId: ObjectId;
      action: string;
      targetType: string;
      targetId: string;
      metadata?: Record<string, unknown>;
    },
    session?: ClientSession,
  ): Promise<void> {
    this.assertWorkspaceId(input.workspaceId);
    await this.col.insertOne(
      {
        _id: new ObjectId(),
        workspaceId: input.workspaceId,
        actorId: input.actorId,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId,
        metadata: input.metadata ?? {},
        createdAt: new Date(),
      },
      { session },
    );
  }
}