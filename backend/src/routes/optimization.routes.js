import { Router } from 'express';
import {
  createOptimization,
  getOptimization,
} from '../controllers/optimization.controller.js';
import {
  createOptimizationSchema,
  runIdParamSchema,
  validateBody,
  validateParams,
} from '../middleware/validate.js';
import {
  optimizeBurstLimiter,
  optimizeDailyLimiter,
} from '../middleware/rateLimit.js';

const router = Router();

router.post(
  '/',
  optimizeBurstLimiter,
  optimizeDailyLimiter,
  validateBody(createOptimizationSchema),
  createOptimization
);

router.get('/:id', validateParams(runIdParamSchema), getOptimization);

export default router;
