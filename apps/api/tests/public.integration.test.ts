import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadEnvironmentFile, parseServerEnv } from '@flowmate/config';
import { publicCapabilitiesResponseSchema, publicPlansResponseSchema } from '@flowmate/contracts';
import { createLogger } from '../src/lib/logger.js';
import { connectMongo, MongoConnection } from '../src/lib/mongo.js';
import { connectRedis, RedisConnection } from '../src/lib/redis.js';
import { createApp } from '../src/app.js';

describe('Public catalog endpoints (Real MongoDB)', () => {
  let mongo: MongoConnection;
  let redis: RedisConnection;
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    loadEnvironmentFile();
    const env = parseServerEnv();
    mongo = await connectMongo(env.MONGODB_URI);
    redis = await connectRedis(env.REDIS_URL);
    app = createApp({
      env,
      logger: createLogger('silent'),
      db: mongo.db,
      mongoClient: mongo.client,
      redisClient: redis.client,
      healthDeps: {
        checkMongo: mongo.checkReadiness,
        checkRedis: redis.checkReadiness,
      },
    });
  });

  afterAll(async () => {
    await Promise.allSettled([mongo?.close(), redis?.close()]);
  });

  it('GET /api/v1/plans returns seeded plans from MongoDB', async () => {
    const res = await request(app).get('/api/v1/plans');
    expect(res.status).toBe(200);
    const parsed = publicPlansResponseSchema.safeParse(res.body);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.data.some((p) => p.code === 'free')).toBe(true);
    }
  });

  it('GET /api/v1/capabilities returns initial integrations without 100+ claims', async () => {
    const res = await request(app).get('/api/v1/capabilities');
    expect(res.status).toBe(200);
    const parsed = publicCapabilitiesResponseSchema.safeParse(res.body);
    expect(parsed.success).toBe(true);
    expect(JSON.stringify(res.body)).not.toContain('100+');
  });
});
