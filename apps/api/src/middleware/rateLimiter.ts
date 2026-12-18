import { Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { RedisReply, RedisStore } from 'rate-limit-redis';
import type { Redis } from 'ioredis';

const REDIS_COMMAND_TIMEOUT_MS = 1500;

async function withRedisTimeout<T>(promise: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Redis rate limiter command timed out')),
          REDIS_COMMAND_TIMEOUT_MS,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function createAuthRateLimiters(redis?: Redis) {
  const buildStore = (prefix: string) =>
    redis
      ? new RedisStore({
          prefix,
          sendCommand: (...args: string[]) =>
            withRedisTimeout(redis.call(args[0]!, ...args.slice(1)) as Promise<RedisReply>),
        })
      : undefined;

  const limitHandler = (req: Request, res: Response) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many authentication attempts. Please try again later.',
        requestId: req.requestId,
      },
    });
  };

  const registerLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    store: buildStore('rl:auth:register:'),
    handler: limitHandler,
  });

  const loginOrRecoveryLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    store: buildStore('rl:auth:login:'),
    handler: limitHandler,
  });

  return { registerLimiter, loginOrRecoveryLimiter };
}
