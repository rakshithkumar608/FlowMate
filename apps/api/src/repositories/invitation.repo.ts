import { ClientSession, Db, ObjectId } from 'mongodb';
import type { InvitationDto, InvitationStatus, Role } from '@flowmate/contracts';
import { TenantDocument, TenantRepository } from './tenant.base.js';

export interface InvitationDocument extends TenantDocument {
  _id: ObjectId;
  workspaceId: ObjectId;
  emailNormalized: string;
  role: Role;
  tokenHash: string;
  invitedBy: ObjectId;
  status: InvitationStatus;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export function toInvitationDto(doc: InvitationDocument): InvitationDto {
  return {
    id: doc._id.toHexString(),
    workspaceId: doc.workspaceId.toHexString(),
    email: doc.emailNormalized,
    role: doc.role,
    status: doc.status,
    invitedBy: doc.invitedBy.toHexString(),
    expiresAt: doc.expiresAt.toISOString(),
    createdAt: doc.createdAt.toISOString(),
  };
}

export class InvitationRepository extends TenantRepository<InvitationDocument> {
  constructor(db: Db) {
    super(db, 'invitations');
  }

  listByWorkspace(workspaceId: ObjectId): Promise<InvitationDocument[]> {
    return this.col
      .find(this.scopedFilter(workspaceId, { status: 'pending' }))
      .sort({ createdAt: -1 })
      .toArray();
  }

  findByIdInWorkspace(
    workspaceId: ObjectId,
    invitationId: ObjectId,
    session?: ClientSession,
  ): Promise<InvitationDocument | null> {
    return this.col.findOne(this.scopedFilter(workspaceId, { _id: invitationId }), { session });
  }

  findPendingByEmail(
    workspaceId: ObjectId,
    emailNormalized: string,
    session?: ClientSession,
  ): Promise<InvitationDocument | null> {
    return this.col.findOne(
      this.scopedFilter(workspaceId, {
        emailNormalized,
        status: 'pending',
        expiresAt: { $gt: new Date() },
      }),
      { session },
    );
  }

  findByTokenHash(tokenHash: string, session?: ClientSession): Promise<InvitationDocument | null> {
    return this.col.findOne({ tokenHash }, { session });
  }

  async create(
    input: {
      workspaceId: ObjectId;
      emailNormalized: string;
      role: Role;
      tokenHash: string;
      invitedBy: ObjectId;
      expiresAt: Date;
    },
    session?: ClientSession,
  ): Promise<InvitationDocument> {
    this.assertWorkspaceId(input.workspaceId);
    const now = new Date();
    const doc: InvitationDocument = {
      _id: new ObjectId(),
      workspaceId: input.workspaceId,
      emailNormalized: input.emailNormalized,
      role: input.role,
      tokenHash: input.tokenHash,
      invitedBy: input.invitedBy,
      status: 'pending',
      expiresAt: input.expiresAt,
      createdAt: now,
      updatedAt: now,
    };
    await this.col.insertOne(doc, { session });
    return doc;
  }

  async rotateToken(
    workspaceId: ObjectId,
    invitationId: ObjectId,
    tokenHash: string,
    expiresAt: Date,
    session?: ClientSession,
  ): Promise<InvitationDocument | null> {
    return this.col.findOneAndUpdate(
      this.scopedFilter(workspaceId, { _id: invitationId, status: 'pending' }),
      { $set: { tokenHash, expiresAt, updatedAt: new Date() } },
      { returnDocument: 'after', session },
    );
  }

  async revoke(workspaceId: ObjectId, invitationId: ObjectId): Promise<boolean> {
    const res = await this.col.updateOne(
      this.scopedFilter(workspaceId, { _id: invitationId, status: 'pending' }),
      { $set: { status: 'revoked', updatedAt: new Date() } },
    );
    return res.matchedCount > 0;
  }

  async markAcceptedAtomically(
    invitationId: ObjectId,
    session?: ClientSession,
  ): Promise<InvitationDocument | null> {
    const now = new Date();
    return this.col.findOneAndUpdate(
      { _id: invitationId, status: 'pending', expiresAt: { $gt: now } },
      { $set: { status: 'accepted', updatedAt: now } },
      { returnDocument: 'after', session },
    );
  }
}