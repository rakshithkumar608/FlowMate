import { ClientSession, Collection, Db, ObjectId } from 'mongodb';
import type { UserProfileDto, UserStatus } from '@flowmate/contracts';

export interface UserDocument {
  _id: ObjectId;
  email: string;
  emailNormalized: string;
  passwordHash: string | null;
  name: string;
  avatarUrl: string | null;
  verifiedAt: Date | null;
  status: UserStatus;
  lastActiveAt: Date;
  preferences: {
    timezone: string;
    dateFormat: string;
    language: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export function toUserProfileDto(doc: UserDocument): UserProfileDto {
  return {
    id: doc._id.toHexString(),
    email: doc.email,
    name: doc.name,
    avatarUrl: doc.avatarUrl,
    verifiedAt: doc.verifiedAt ? doc.verifiedAt.toISOString() : null,
    status: doc.status,
    preferences: doc.preferences,
    createdAt: doc.createdAt.toISOString(),
  };
}

export class UserRepository {
  private readonly col: Collection<UserDocument>;

  constructor(db: Db) {
    this.col = db.collection<UserDocument>('users');
  }

  findById(userId: string, session?: ClientSession): Promise<UserDocument | null> {
    if (!ObjectId.isValid(userId)) return Promise.resolve(null);
    return this.col.findOne({ _id: new ObjectId(userId) }, { session });
  }

  findByEmailNormalized(
    emailNormalized: string,
    session?: ClientSession,
  ): Promise<UserDocument | null> {
    return this.col.findOne({ emailNormalized }, { session });
  }

  async create(
    input: {
      email: string;
      emailNormalized: string;
      passwordHash: string | null;
      name: string;
      avatarUrl?: string | null;
      verifiedAt?: Date | null;
    },
    session?: ClientSession,
  ): Promise<UserDocument> {
    const now = new Date();
    const doc: UserDocument = {
      _id: new ObjectId(),
      email: input.email,
      emailNormalized: input.emailNormalized,
      passwordHash: input.passwordHash,
      name: input.name,
      avatarUrl: input.avatarUrl ?? null,
      verifiedAt: input.verifiedAt ?? null,
      status: 'active',
      lastActiveAt: now,
      preferences: {
        timezone: 'UTC',
        dateFormat: 'YYYY-MM-DD',
        language: 'en',
      },
      createdAt: now,
      updatedAt: now,
    };
    await this.col.insertOne(doc, { session });
    return doc;
  }

  async markVerified(userId: ObjectId, session?: ClientSession): Promise<void> {
    const now = new Date();
    await this.col.updateOne(
      { _id: userId, verifiedAt: null },
      { $set: { verifiedAt: now, updatedAt: now } },
      { session },
    );
  }

  async clearUnverifiedPasswordAndVerify(
    userId: ObjectId,
    session?: ClientSession,
  ): Promise<void> {
    const now = new Date();
    await this.col.updateOne(
      { _id: userId, verifiedAt: null },
      { $set: { passwordHash: null, verifiedAt: now, updatedAt: now } },
      { session },
    );
  }

  async updatePasswordHash(
    userId: ObjectId,
    passwordHash: string,
    session?: ClientSession,
  ): Promise<void> {
    await this.col.updateOne(
      { _id: userId },
      { $set: { passwordHash, updatedAt: new Date() } },
      { session },
    );
  }

  async touchLastActive(userId: ObjectId): Promise<void> {
    await this.col.updateOne({ _id: userId }, { $set: { lastActiveAt: new Date() } });
  }

  async touchLastActiveIfPasswordMatches(
    userId: ObjectId,
    expectedPasswordHash: string,
    session?: ClientSession,
  ): Promise<boolean> {
    const res = await this.col.updateOne(
      {
        _id: userId,
        passwordHash: expectedPasswordHash,
        status: 'active',
        verifiedAt: { $ne: null },
      },
      { $set: { lastActiveAt: new Date() } },
      { session },
    );
    return res.matchedCount > 0;
  }
}
