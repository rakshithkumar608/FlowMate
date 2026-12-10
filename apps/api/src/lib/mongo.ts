import { Db, MongoClient } from 'mongodb';

export interface MongoConnection {
  client: MongoClient;
  db: Db;
  checkReadiness: () => Promise<{ ok: boolean; isReplicaSet: boolean }>;
  close: () => Promise<void>;
}

export async function connectMongo(uri: string): Promise<MongoConnection> {
  const client = new MongoClient(uri, {
    maxPoolSize: 20,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
  });

  await client.connect();
  const db = client.db();

  async function checkReadiness(): Promise<{ ok: boolean; isReplicaSet: boolean }> {
    try {
      await db.command({ ping: 1 });
      const hello = await db.admin().command({ hello: 1 });
      const isReplicaSet = Boolean(hello.setName) || Boolean(hello.msg === 'isdbgrid');
      return {
        ok: true,
        isReplicaSet,
      };
    } catch {
      return {
        ok: false,
        isReplicaSet: false,
      };
    }
  }

  return {
    client,
    db,
    checkReadiness,
    close: async () => {
      await client.close();
    },
  };
}
