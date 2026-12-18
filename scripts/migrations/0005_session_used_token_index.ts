import type { Db } from 'mongodb';
import type { MigrationDefinition } from './0001_init_migrations_collection.js';

export const migration0005: MigrationDefinition = {
  id: '0005_session_used_token_index',
  description: 'Index historical rotated refresh token hashes on sessions for reuse detection',
  async up(db: Db) {
    await db
      .collection('sessions')
      .createIndex({ usedTokenHashes: 1 }, { name: 'idx_sessions_used_tokens' });
  },
};
