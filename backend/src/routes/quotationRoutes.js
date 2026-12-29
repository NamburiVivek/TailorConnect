import { Router } from 'express';
import { createQuotationController } from '../controllers/quotationController.js';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/apiResponse.js';
import {
  createQuotationRequestSchema,
  quotationIdParamsSchema,
  respondQuotationSchema,
  updateQuotationSchema,
} from '../validators/orderValidators.js';

export function createQuotationRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const controller = createQuotationController(deps);

  router.use(verifyTokenMiddleware);

  router.get('/', asyncHandler(controller.listQuotations));
  router.post(
    '/request',
    validate({ body: createQuotationRequestSchema }),
    asyncHandler(controller.requestQuotation)
  );
  router.post(
    '/:id/respond',
    validate({ params: quotationIdParamsSchema, body: respondQuotationSchema }),
    asyncHandler(controller.respondQuotation)
  );

  return router;
}

export function createAdminQuotationRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const controller = createQuotationController(deps);

  router.use(verifyTokenMiddleware, requireAdmin);

  router.get('/', asyncHandler(controller.listQuotations));
  router.patch(
    '/:id',
    validate({ params: quotationIdParamsSchema, body: updateQuotationSchema }),
    asyncHandler(controller.updateAdminQuotation)
  );

  return router;
}
