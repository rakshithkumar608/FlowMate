import { ClientSession, Db, ObjectId } from 'mongodb';
import type { NotificationDto } from '@flowmate/contracts';
import { TenantDocument, TenantRepository } from './tenant.base.js';

export interface NotificationDocument extends TenantDocument {
  _id: ObjectId;
  workspaceId: ObjectId;
  userId: ObjectId;
  type: string;
  title: string;
  body: string;
  targetUrl: string;
  readAt: Date | null;
  createdAt: Date;
}

export function toNotificationDto(doc: NotificationDocument): NotificationDto {
  return {
    id: doc._id.toHexString(),
    workspaceId: doc.workspaceId.toHexString(),
    type: doc.type,
    title: doc.title,
    body: doc.body,
    targetUrl: doc.targetUrl,
    readAt: doc.readAt ? doc.readAt.toISOString() : null,
    createdAt: doc.createdAt.toISOString(),
  };
}

export class NotificationRepository extends TenantRepository<NotificationDocument> {
  constructor(db: Db) {
    super(db, 'notifications');
  }

  listForUserInWorkspace(workspaceId: ObjectId, userId: ObjectId, limit = 30) {
    return this.col
      .find(this.scopedFilter(workspaceId, { userId }))
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
  }

  countUnread(workspaceId: ObjectId, userId: ObjectId): Promise<number> {
    return this.col.countDocuments(this.scopedFilter(workspaceId, { userId, readAt: null }));
  }

  async create(
    input: {
      workspaceId: ObjectId;
      userId: ObjectId;
      type: string;
      title: string;
      body: string;
      targetUrl: string;
    },
    session?: ClientSession,
  ): Promise<NotificationDocument> {
    this.assertWorkspaceId(input.workspaceId);
    const doc: NotificationDocument = {
      _id: new ObjectId(),
      workspaceId: input.workspaceId,
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      targetUrl: input.targetUrl,
      readAt: null,
      createdAt: new Date(),
    };
    await this.col.insertOne(doc, { session });
    return doc;
  }

  async markRead(
    workspaceId: ObjectId,
    userId: ObjectId,
    notificationId: ObjectId,
  ): Promise<NotificationDocument | null> {
    return this.col.findOneAndUpdate(
      this.scopedFilter(workspaceId, { _id: notificationId, userId }),
      { $set: { readAt: new Date() } },
      { returnDocument: 'after' },
    );
  }

  async markAllRead(workspaceId: ObjectId, userId: ObjectId): Promise<number> {
    const res = await this.col.updateMany(
      this.scopedFilter(workspaceId, { userId, readAt: null }),
      { $set: { readAt: new Date() } },
    );
    return res.modifiedCount;
  }
}