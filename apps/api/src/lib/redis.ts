import { Redis } from 'ioredis';

export interface RedisConnection {
  client: Redis;
  checkReadiness: () => Promise<boolean>;
  close: () => Promise<void>;
}

export async function connectRedis(redisUrl: string): Promise<RedisConnection> {
  const client = new Redis(redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    lazyConnect: true,
  });

  client.on('error', () => {
    //Readiness & Server lifecycle handle connection error cleanly without unhandled emitter crasher.
  });

  await client.connect();
  const pong = await client.ping();
  if (pong !== 'PONG') {
    throw new Error(`Unexpected Redis PING response: ${pong}`);
  }

  async function checkReadiness(): Promise<boolean> {
    let timer: NodeJS.Timeout | undefined;
    try {
      const res = await Promise.race([
        client.ping(),
        new Promise<string>((_, reject) => {
          timer = setTimeout(() => reject(new Error('Redis readiness timeout')), 2000);
        }),
      ]);
      return res === 'PONG';
    } catch {
      return false;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  return {
    client,
    checkReadiness,
    close: async () => {
      let timer: NodeJS.Timeout | undefined;
      try {
        await Promise.race([
          client.quit(),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error('Redis quit timed out')), 2000);
          }),
        ]);
      } catch {
        client.disconnect();
      } finally {
        if (timer) clearTimeout(timer);
      }
    },
  };
}
