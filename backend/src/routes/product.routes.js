import { Router } from 'express';
import {
  listProducts,
  listRunsForProduct,
} from '../controllers/product.controller.js';
import {
  asinParamSchema,
  marketplaceQuerySchema,
  validateParams,
  validateQuery,
} from '../middleware/validate.js';

const router = Router();

router.get('/', listProducts);

router.get(
  '/:asin/runs',
  validateParams(asinParamSchema),
  validateQuery(marketplaceQuerySchema),
  listRunsForProduct
);

export default router;
