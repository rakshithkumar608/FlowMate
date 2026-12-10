import { Redis } from 'ioredis';
import { MongoClient } from 'mongodb';
import pino from 'pino';
import { loadEnvironmentFile, parseServerEnv } from '@flowmate/config';

async function bootstrapWorker() {
  loadEnvironmentFile();
  const env = parseServerEnv();
  const logger = pino({ level: env.LOG_LEVEL, base: { service: 'flowmate-worker' } });

  const mongoClient = new MongoClient(env.MONGODB_URI, {
    maxPoolSize: 15,
    serverSelectionTimeoutMS: 5000,
  });

  await mongoClient.connect();
  await mongoClient.db().command({ ping: 1 });

  const redis = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
  });
  const pong = await redis.ping();
  if (pong !== 'PONG') {
    throw new Error(`Redis ping failed in worker: ${pong}`);
  }
  logger.info('FlowMate worker runtime initialized (MongoDB + Redis verified)');

  const heartbeat = setInterval(async () => {
    try {
      await redis.set('flowmate:worker:heartbeat', new Date().toISOString(), 'EX', 60);
    } catch (err) {
      logger.error({ err }, 'Worker heartbeat update failed');
    }
  }, 15_000);

  let isShuttingDown = false;

  const closeRedisWithDeadline = async (timeoutMs: number = 2000) => {
    let timer: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        redis.quit(),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('Redis quit timed out')), timeoutMs);
        }),
      ]);
    } catch (err) {
      logger.warn({ err }, 'Forcing Redis disconnect after graceful quit timeout');
      redis.disconnect();
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  const shutdown = async (signal: string) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    logger.info({ signal }, 'Draining FlowMate worker...');
    clearInterval(heartbeat);
    await Promise.allSettled([closeRedisWithDeadline(), mongoClient.close()]);
    logger.info('FlowMate worker stopped cleanly');
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrapWorker().catch((err) => {
  console.error('Failed to start FlowMate worker:', err);
  process.exit(1);
});
