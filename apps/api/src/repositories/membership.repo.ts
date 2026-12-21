import { ClientSession, Db, ObjectId } from 'mongodb';
import type { Role } from '@flowmate/contracts';
import { TenantDocument, TenantRepository } from './tenant.base.js';

export interface MembershipDocument extends TenantDocument {
  _id: ObjectId;
  workspaceId: ObjectId;
  userId: ObjectId;
  role: Role;
  capabilities: string[];
  lastActiveAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export class MembershipRepository extends TenantRepository<MembershipDocument> {
  constructor(db: Db) {
    super(db, 'memberships');
  }

  findByWorkspaceAndUser(
    workspaceId: ObjectId,
    userId: ObjectId,
    session?: ClientSession,
  ): Promise<MembershipDocument | null> {
    return this.col.findOne(this.scopedFilter(workspaceId, { userId }), { session });
  }

  findByIdInWorkspace(
    workspaceId: ObjectId,
    membershipId: ObjectId,
    session?: ClientSession,
  ): Promise<MembershipDocument | null> {
    return this.col.findOne(this.scopedFilter(workspaceId, { _id: membershipId }), { session });
  }

  listByUser(userId: ObjectId): Promise<MembershipDocument[]> {
    return this.col.find({ userId }).sort({ lastActiveAt: -1 }).toArray();
  }

  listByWorkspace(workspaceId: ObjectId): Promise<MembershipDocument[]> {
    return this.col.find(this.scopedFilter(workspaceId)).sort({ createdAt: 1 }).toArray();
  }

  countByWorkspace(workspaceId: ObjectId): Promise<number> {
    return this.col.countDocuments(this.scopedFilter(workspaceId));
  }

  countOwners(workspaceId: ObjectId, session?: ClientSession): Promise<number> {
    return this.col.countDocuments(this.scopedFilter(workspaceId, { role: 'owner' }), { session });
  }

  async create(
    input: {
      workspaceId: ObjectId;
      userId: ObjectId;
      role: Role;
      capabilities: string[];
    },
    session?: ClientSession,
  ): Promise<MembershipDocument> {
    this.assertWorkspaceId(input.workspaceId);
    const now = new Date();
    const doc: MembershipDocument = {
      _id: new ObjectId(),
      workspaceId: input.workspaceId,
      userId: input.userId,
      role: input.role,
      capabilities: input.capabilities,
      lastActiveAt: now,
      createdAt: now,
      updatedAt: now,
    };
    await this.col.insertOne(doc, { session });
    return doc;
  }

  async updateMember(
    workspaceId: ObjectId,
    membershipId: ObjectId,
    patch: { role?: Role; capabilities?: string[] },
    session?: ClientSession,
  ): Promise<MembershipDocument | null> {
    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (patch.role !== undefined) update.role = patch.role;
    if (patch.capabilities !== undefined) update.capabilities = patch.capabilities;

    return this.col.findOneAndUpdate(
      this.scopedFilter(workspaceId, { _id: membershipId }),
      { $set: update },
      { returnDocument: 'after', session },
    );
  }

  async removeMember(
    workspaceId: ObjectId,
    membershipId: ObjectId,
    session?: ClientSession,
  ): Promise<boolean> {
    const res = await this.col.deleteOne(this.scopedFilter(workspaceId, { _id: membershipId }), {
      session,
    });
    return res.deletedCount > 0;
  }
}