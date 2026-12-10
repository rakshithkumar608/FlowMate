import { Redis } from 'ioredis';

export interface RedisConnection {
  client: Redis;
  checkReadiness: () => Promise<boolean>;
  close: () => Promise<void>;
}

export async function connectRedis(redishUrl: string): Promise<RedisConnection> {
  const client = new Redis(redishUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    lazyConnect: true,
  });

  await client.connect();
  const pong = await client.ping();
  if (pong !== 'PONG') {
    throw new Error(`Unexpected Redis PING response: ${pong}`);
  }

  async function checkReadiness(): Promise<boolean> {
    try {
      const res = await client.ping();
      return res === 'PONG';
    } catch {
      return false;
    }
  }
  return {
    client,
    checkReadiness,
    close: async () => {
      await client.quit();
    },
  };
}
