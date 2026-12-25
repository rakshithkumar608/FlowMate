import { createHash } from 'node:crypto';
import { MongoClient } from 'mongodb';
import { loadEnvironmentFile, parseServerEnv } from '../packages/config/src/index.js';
import { migration0001 } from './migrations/0001_init_migrations_collection.js';
import { migration0002 } from './migrations/0002_seed_public_plans.js';
import { migration0003 } from './migrations/0003_update_yearly_plan_pricing.js';
import { migration0004 } from './migrations/0004_auth_collections.js';
import { migration0005 } from './migrations/0005_session_used_token_index.js';
import { migration0006 } from './migrations/0006_tenancy_collections.js';
import { migration0007 } from './migrations/0007_workflow_collections.js';

const migrations = [
  migration0001,
  migration0002,
  migration0003,
  migration0004,
  migration0005,
  migration0006,
  migration0007,
];

async function runMigrations() {
  loadEnvironmentFile();
  const env = parseServerEnv();
  const client = new MongoClient(env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });

  await client.connect();
  try {
    const db = client.db();
    const hello = await db.admin().command({ hello: 1 });
    if (!hello.setName && hello.msg !== 'isdbgrid') {
      throw new Error(
        'MongoDB Replica Set is required for FlowMate ACID transactions (no setName detected).',
      );
    }

    const col = db.collection<{ id: string; checksum: string; appliedAt: Date }>('_migrations');

    for (const migration of migrations) {
      const checksum = createHash('sha256')
        .update(`${migration.id}:${migration.up.toString()}`)
        .digest('hex');

      const already = await col.findOne({ id: migration.id });
      if (already) {
        if (already.checksum !== checksum) {
          throw new Error(`Checksum mismatch for already applied migration ${migration.id}`);
        }
        process.stdout.write(`[SKIP] ${migration.id} already applied\n`);
        continue;
      }

      process.stdout.write(`[APPLY] ${migration.id} — ${migration.description}\n`);
      await migration.up(db);
      await col.insertOne({ id: migration.id, checksum, appliedAt: new Date() });
      process.stdout.write(`[DONE] ${migration.id}\n`);
    }
  } finally {
    await client.close();
  }
}

runMigrations().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
