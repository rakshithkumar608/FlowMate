import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { CapabilitiesService } from '../services/capabilities.service.js';
import { PlansService } from '../services/plans.service.js';

export function createPublicRouter(
  plansService: PlansService,
  capabilitiesService: CapabilitiesService,
): Router {
  const router = Router();

  const publicLimiter = rateLimit({
    windowMs: 60_000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many requests, please try again shortly.',
          requestId: req.requestId,
        },
      });
    },
  });

  router.get('/plans', publicLimiter, async (req, res, next) => {
    try {
      const plans = await plansService.listPublicPlans();
      res.status(200).json({
        data: plans,
        meta: { requestId: req.requestId },
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/capabilities', publicLimiter, (req, res) => {
    const capabilities = capabilitiesService.getPublicCapabilities();
    res.status(200).json({
      data: capabilities,
      meta: { requestId: req.requestId },
    });
  });

  return router;
}
