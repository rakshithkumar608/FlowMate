import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadEnvironmentFile, parseServerEnv } from '@flowmate/config';
import { livenessResponseSchema, readinessResponseSchema } from '@flowmate/contracts';
import { createLogger } from '../src/lib/logger.js';
import { connectMongo, MongoConnection } from '../src/lib/mongo.js';
import { connectRedis, RedisConnection } from '../src/lib/redis.js';
import { createApp } from '../src/app.js';

describe('Health endpoints (Real MongoDB RS + Redis)', () => {
  let mongo: MongoConnection;
  let redis: RedisConnection;
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    loadEnvironmentFile();
    const env = parseServerEnv();
    const logger = createLogger('silent');
    mongo = await connectMongo(env.MONGODB_URI);
    redis = await connectRedis(env.REDIS_URL);
    app = createApp({
      env,
      logger,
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

  it('GET /api/v1/health/live returns 200 and matches contract', async () => {
    const res = await request(app).get('/api/v1/health/live');
    expect(res.status).toBe(200);
    expect(livenessResponseSchema.safeParse(res.body).success).toBe(true);
  });

  it('GET /api/v1/health/ready returns 200 when Mongo RS and Redis are healthy', async () => {
    const res = await request(app).get('/api/v1/health/ready');
    expect(res.status).toBe(200);
    expect(readinessResponseSchema.safeParse(res.body).success).toBe(true);
  });

  it('GET /api/v1/health/ready returns 503 when Redis check reports down', async () => {
    const env = parseServerEnv();
    const degradedApp = createApp({
      env,
      logger: createLogger('silent'),
      db: mongo.db,
      mongoClient: mongo.client,
      redisClient: redis.client,
      healthDeps: {
        checkMongo: mongo.checkReadiness,
        checkRedis: async () => false,
      },
    });
    const res = await request(degradedApp).get('/api/v1/health/ready');
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('DEPENDENCY_UNAVAILABLE');
  });
});
