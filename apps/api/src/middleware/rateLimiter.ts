import { Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { RedisReply, RedisStore } from 'rate-limit-redis';
import type { Redis } from 'ioredis';

export function createAuthRateLimiters(redis?: Redis) {
  const buildStore = (prefix: string) =>
    redis
      ? new RedisStore({
          prefix,
          sendCommand: (...args: string[]) =>
            redis.call(args[0]!, ...args.slice(1)) as Promise<RedisReply>,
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
    store: buildStore('rl:auth:register:'),
    handler: limitHandler,
  });

  const loginOrRecoveryLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    store: buildStore('rl:auth:login:'),
    handler: limitHandler,
  });

  return { registerLimiter, loginOrRecoveryLimiter };
}
