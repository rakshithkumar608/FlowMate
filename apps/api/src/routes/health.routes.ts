import { Router } from "express";

export interface HealthDependencies {
  checkMongo: () => Promise<{ok: boolean; isReplicaSet: boolean}>;
  checkRedis: () => Promise<boolean>;
}


export function createHealthRouter(deps: HealthDependencies): Router {
  const router = Router();

  router.get('/live', (req, res) => {
    res.status(200).json({
      data: {
        status: 'ok',
        service: 'flowmate-api',
        uptimeSec: Number(process.uptime().toFixed(2)),
        timestamp: new Date().toISOString(),
      },
      meta: {
        requestId: req.requestId,
      },
    });
  });

  router.get('/ready', async (req, res) => {
    const [mongo, redisOk] = await Promise.all([deps.checkMongo(), deps.checkRedis()]);
    const allReady = mongo.ok && mongo.isReplicaSet && redisOk;

    if (!allReady) {
      res.status(503).json({
        error: {
          code: 'DEPENDENCY_UNAVAILABLE',
          message: 'One or more required dependencies are unavailable',
          details: {
            mongodb: mongo.ok ? 'up' : 'down',
            mongodbReplicaSet: mongo.isReplicaSet ? 'up' : 'down',
            redis: redisOk ? 'up' : 'down',
          },
          requestId: req.requestId,
        },
      });
      return;
    }

    res.status(200).json({
      data: {
        status: 'ready',
        checks: {
          mongodb: 'up',
          mongodbReplicaSet: 'up',
          redis: 'up',
        },
        timestamp: new Date().toISOString(),
      },
      meta: {
        requestId: req.requestId,
      },
    });
  });

  return router;
}
