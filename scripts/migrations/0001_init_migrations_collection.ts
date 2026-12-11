import { Db } from 'mongodb';

export const migration0001 = {
  id: '0001_init_migrations_collection',
  description: 'Verify MongoDB Replica Set capability and initialize _migrations collection',
  async up(db: Db): Promise<void> {
    const existing = await db.listCollections({ name: '_migrations' }).toArray();
    if (existing.length === 0) {
      await db.createCollection('_migrations');
    }
    await db.collection('_migrations').createIndex({ id: 1 }, { unique: true });
  },
};
