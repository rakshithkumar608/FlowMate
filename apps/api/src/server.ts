import { loadEnvironmentFile, parseServerEnv } from "@flowmate/config";
import { createLogger } from "./lib/logger.js";
import { connectMongo } from "./lib/mongo.js";
import { connectRedis } from "./lib/redis.js";
import { createApp } from "./app.js";

async function bootstrap() {
  loadEnvironmentFile();
  const env = parseServerEnv();
  const logger = createLogger(env.LOG_LEVEL);

  const mongo = await connectMongo(env.MONGODB_URI);
  const mongoStatus = await mongo.checkReadiness();
  if (!mongoStatus.isReplicaSet) {
    logger.warn('MongoDB is connected, but Replica Set was not detected. Transactions require a Replica Set.');
  }

  const redis = await connectRedis(env.REDIS_URL);

  const app = createApp({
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



  const server = app.listen(env.PORT, () => {
    logger.info({  port: env.PORT, env: env.NODE_ENV}, 'FlowMate API listening');
  });

  const shutdown = async (signal: string) => {
    logger.info({signal}, 'Shutting down FlowMate API...');
    server.close(async () => {
      await Promise.allSettled([mongo.close(), redis.close()]);
      logger.info("FlowMate API shutdown complete");
      process.exit(0);
    });
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((err) => {
  console.error('Failed to start FlowMate API:', err);
  process.exit(1);
});
