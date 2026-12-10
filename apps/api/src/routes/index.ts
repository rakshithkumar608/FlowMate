import { Router } from "express";
import { createHealthRouter, HealthDependencies } from "./health.routes.js";

export function createApiV1Router(deps: HealthDependencies): Router {
  const router = Router();
  router.use('/health', createHealthRouter(deps));
  return router;
}
