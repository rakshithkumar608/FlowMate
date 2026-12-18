import { ClientSession, Collection, Db, ObjectId } from 'mongodb';

export type AuthTokenPurpose = 'email_verify' | 'password_reset';

export interface AuthTokenDocument {
  _id: ObjectId;
  userId: ObjectId;
  hash: string;
  purpose: AuthTokenPurpose;
  usedAt: Date | null;
  expiresAt: Date;
  createdAt: Date;
}

export class AuthTokenRepository {
  private readonly col: Collection<AuthTokenDocument>;

  constructor(db: Db) {
    this.col = db.collection<AuthTokenDocument>('authTokens');
  }

  async create(
    input: {
      userId: ObjectId;
      hash: string;
      purpose: AuthTokenPurpose;
      expiresAt: Date;
    },
    session?: ClientSession,
  ): Promise<void> {
    await this.col.insertOne(
      {
        _id: new ObjectId(),
        userId: input.userId,
        hash: input.hash,
        purpose: input.purpose,
        usedAt: null,
        expiresAt: input.expiresAt,
        createdAt: new Date(),
      },
      { session },
    );
  }

  async invalidateUnusedByUser(
    userId: ObjectId,
    purpose: AuthTokenPurpose,
    session?: ClientSession,
  ): Promise<void> {
    await this.col.updateMany(
      { userId, purpose, usedAt: null },
      { $set: { usedAt: new Date() } },
      { session },
    );
  }

  async consumeValidToken(
    hash: string,
    purpose: AuthTokenPurpose,
    session?: ClientSession,
  ): Promise<AuthTokenDocument | null> {
    const now = new Date();
    return this.col.findOneAndUpdate(
      {
        hash,
        purpose,
        usedAt: null,
        expiresAt: { $gt: now },
      },
      { $set: { usedAt: now } },
      { returnDocument: 'after', session },
    );
  }
}
