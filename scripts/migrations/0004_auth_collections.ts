import { Db } from 'mongodb';

export const migration0004 = {
  id: '0004_auth_collections',
  description: 'Initialize users, sessions, authTokens, and oauthAccounts collections and indexes',
  async up(db: Db): Promise<void> {
    const existingNames = new Set((await db.listCollections().toArray()).map((c) => c.name));

    for (const name of ['users', 'sessions', 'authTokens', 'oauthAccounts']) {
      if (!existingNames.has(name)) {
        await db.createCollection(name);
      }
    }

    await db.collection('users').createIndex({ emailNormalized: 1 }, { unique: true });

    const sessions = db.collection('sessions');
    await sessions.createIndex({ tokenHash: 1 }, { unique: true });
    await sessions.createIndex({ userId: 1, revokedAt: 1 });
    await sessions.createIndex({ familyId: 1 });
    await sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

    const authTokens = db.collection('authTokens');
    await authTokens.createIndex({ hash: 1 }, { unique: true });
    await authTokens.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await authTokens.createIndex({ userId: 1, purpose: 1, usedAt: 1 });

    const oauthAccounts = db.collection('oauthAccounts');
    await oauthAccounts.createIndex({ provider: 1, subject: 1 }, { unique: true });
    await oauthAccounts.createIndex({ userId: 1 });
  },
};
