import express, { Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import { pinoHttp } from 'pino-http';
import { Logger } from 'pino';
import { RUNTIME_LIMITS, ServerEnv } from '@flowmate/config';
import { requestIdMiddleware } from './middleware/requestId.js';
import { notFoundMiddleware } from './middleware/notFound.js';
import { createErrorHandler } from './middleware/errorHandler.js';
import { createApiV1Router } from './routes/index.js';
import { HealthDependencies } from './routes/health.routes.js';

export interface CreateAppOptions {
  env: ServerEnv;
  logger: Logger;
  healthDeps: HealthDependencies;
}

export function createApp({ env, logger, healthDeps }: CreateAppOptions): Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(requestIdMiddleware);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.requestId,
    }),
  );
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.corsOriginsList.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    }),
  );
  app.use(compression());
  app.use(express.json({ limit: RUNTIME_LIMITS.maxPayloadBytes }));

  app.use('/api/v1', createApiV1Router(healthDeps));

  app.use(notFoundMiddleware);
  app.use(createErrorHandler(logger));

  return app;
}
