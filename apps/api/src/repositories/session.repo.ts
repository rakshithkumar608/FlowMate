import { ClientSession, Collection, Db, ObjectId } from 'mongodb';
import type { SessionDto } from '@flowmate/contracts';

export interface SessionDocument {
  _id: ObjectId;
  userId: ObjectId;
  familyId: string;
  tokenHash: string;
  previousTokenHash: string | null;
  usedTokenHashes?: string[];
  revokedAt: Date | null;
  revokedReason: string | null;
  userAgent: string;
  ipAddress: string;
  lastActiveAt: Date;
  expiresAt: Date;
  createdAt: Date;
}

export function toSessionDto(doc: SessionDocument, currentSessionId?: string): SessionDto {
  return {
    id: doc._id.toHexString(),
    userAgent: doc.userAgent,
    ipAddress: doc.ipAddress,
    lastActiveAt: doc.lastActiveAt.toISOString(),
    expiresAt: doc.expiresAt.toISOString(),
    createdAt: doc.createdAt.toISOString(),
    isCurrent: currentSessionId === doc._id.toHexString(),
  };
}

export class SessionRepository {
  private readonly col: Collection<SessionDocument>;

  constructor(db: Db) {
    this.col = db.collection<SessionDocument>('sessions');
  }

  async create(
    input: {
      userId: ObjectId;
      familyId: string;
      tokenHash: string;
      userAgent: string;
      ipAddress: string;
      expiresAt: Date;
    },
    session?: ClientSession,
  ): Promise<SessionDocument> {
    const now = new Date();
    const doc: SessionDocument = {
      _id: new ObjectId(),
      userId: input.userId,
      familyId: input.familyId,
      tokenHash: input.tokenHash,
      previousTokenHash: null,
      usedTokenHashes: [],
      revokedAt: null,
      revokedReason: null,
      userAgent: input.userAgent,
      ipAddress: input.ipAddress,
      lastActiveAt: now,
      expiresAt: input.expiresAt,
      createdAt: now,
    };
    await this.col.insertOne(doc, { session });
    return doc;
  }

  findActiveById(sessionId: string): Promise<SessionDocument | null> {
    if (!ObjectId.isValid(sessionId)) return Promise.resolve(null);
    return this.col.findOne({
      _id: new ObjectId(sessionId),
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });
  }

  findByTokenOrPreviousHash(tokenHash: string): Promise<SessionDocument | null> {
    return this.col.findOne({
      $or: [{ tokenHash }, { previousTokenHash: tokenHash }, { usedTokenHashes: tokenHash }],
    });
  }

  async rotateTokenAtomically(input: {
    sessionId: ObjectId;
    expectedTokenHash: string;
    newTokenHash: string;
    newExpiresAt: Date;
  }): Promise<SessionDocument | null> {
    const now = new Date();
    return this.col.findOneAndUpdate(
      {
        _id: input.sessionId,
        tokenHash: input.expectedTokenHash,
        revokedAt: null,
        expiresAt: { $gt: now },
      },
      {
        $set: {
          previousTokenHash: input.expectedTokenHash,
          tokenHash: input.newTokenHash,
          expiresAt: input.newExpiresAt,
          lastActiveAt: now,
        },
        $push: {
          usedTokenHashes: input.expectedTokenHash,
        },
      },
      { returnDocument: 'after' },
    );
  }

  async revokeFamily(familyId: string, reason: string): Promise<void> {
    await this.col.updateMany(
      { familyId, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: reason } },
    );
  }

  async revokeByIdForUser(sessionId: string, userId: string, reason: string): Promise<boolean> {
    if (!ObjectId.isValid(sessionId) || !ObjectId.isValid(userId)) return false;
    const res = await this.col.updateOne(
      { _id: new ObjectId(sessionId), userId: new ObjectId(userId), revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: reason } },
    );
    return res.matchedCount > 0;
  }

  async revokeByTokenHash(tokenHash: string, reason: string): Promise<boolean> {
    const res = await this.col.updateOne(
      { tokenHash, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: reason } },
    );
    return res.matchedCount > 0;
  }

  async revokeAllForUser(userId: ObjectId, reason: string, session?: ClientSession): Promise<void> {
    await this.col.updateMany(
      { userId, revokedAt: null },
      { $set: { revokedAt: new Date(), revokedReason: reason } },
      { session },
    );
  }

  listActiveByUser(userId: string): Promise<SessionDocument[]> {
    if (!ObjectId.isValid(userId)) return Promise.resolve([]);
    return this.col
      .find({
        userId: new ObjectId(userId),
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      })
      .sort({ lastActiveAt: -1 })
      .toArray();
  }
}
