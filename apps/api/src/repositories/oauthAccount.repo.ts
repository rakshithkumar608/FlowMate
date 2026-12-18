import { ClientSession, Collection, Db, ObjectId } from 'mongodb';

export type OAuthProviderName = 'google' | 'github';

export interface OAuthAccountDocument {
  _id: ObjectId;
  userId: ObjectId;
  provider: OAuthProviderName;
  subject: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

export class OAuthAccountRepository {
  private readonly col: Collection<OAuthAccountDocument>;

  constructor(db: Db) {
    this.col = db.collection<OAuthAccountDocument>('oauthAccounts');
  }

  findByProviderSubject(
    provider: OAuthProviderName,
    subject: string,
    session?: ClientSession,
  ): Promise<OAuthAccountDocument | null> {
    return this.col.findOne({ provider, subject }, { session });
  }

  async linkAccount(
    input: {
      userId: ObjectId;
      provider: OAuthProviderName;
      subject: string;
      email: string;
    },
    session?: ClientSession,
  ): Promise<void> {
    const now = new Date();
    await this.col.insertOne(
      {
        _id: new ObjectId(),
        userId: input.userId,
        provider: input.provider,
        subject: input.subject,
        email: input.email,
        createdAt: now,
        updatedAt: now,
      },
      { session },
    );
  }
}
