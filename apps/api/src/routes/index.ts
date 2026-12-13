import { Router } from "express";
import { createHealthRouter, HealthDependencies } from "./health.routes.js";
import { Db } from "mongodb";
import { PlansService } from "../services/plans.service.js";
import { CapabilitiesService } from '../services/capabilities.service.js';
import { createPublicRouter } from "./public.routes.js";

export interface ApiDependencies {
  healthDeps: HealthDependencies;
  db: Db;
}

export function createApiV1Router({ healthDeps, db}: ApiDependencies): Router {
  const router = Router();
  const plansService = new PlansService(db);
  const capabilitiesService = new CapabilitiesService();


  router.use('/health', createHealthRouter(healthDeps));
  router.use('/', createPublicRouter(plansService, capabilitiesService));
  return router;
}
