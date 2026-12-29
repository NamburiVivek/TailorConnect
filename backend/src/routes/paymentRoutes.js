import { Router } from 'express';
import { createPaymentController } from '../controllers/paymentController.js';
import { requireAdmin } from '../middleware/auth.js';
import { strictRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/apiResponse.js';
import {
  createPaymentOrderSchema,
  createSavedMethodSchema,
  markFailedSchema,
  offlinePaymentSchema,
  paymentIdParamsSchema,
  validateCouponSchema,
  verifyPaymentSchema,
} from '../validators/paymentValidators.js';

export function createPaymentRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const controller = createPaymentController(deps);

  router.use(verifyTokenMiddleware);

  router.get('/', asyncHandler(controller.listPayments));
  router.get('/methods', asyncHandler(controller.listMethods));
  router.post(
    '/methods',
    validate({ body: createSavedMethodSchema }),
    asyncHandler(controller.addMethod)
  );
  router.patch(
    '/methods/:id/default',
    validate({ params: paymentIdParamsSchema }),
    asyncHandler(controller.setDefaultMethod)
  );
  router.delete(
    '/methods/:id',
    validate({ params: paymentIdParamsSchema }),
    asyncHandler(controller.deleteMethod)
  );

  router.post(
    '/validate-coupon',
    strictRateLimiter,
    validate({ body: validateCouponSchema }),
    asyncHandler(controller.validateCoupon)
  );
  router.post(
    '/create-order',
    strictRateLimiter,
    validate({ body: createPaymentOrderSchema }),
    asyncHandler(controller.createOrder)
  );
  router.post(
    '/verify',
    strictRateLimiter,
    validate({ body: verifyPaymentSchema }),
    asyncHandler(controller.verifyPayment)
  );
  router.post(
    '/mark-failed',
    strictRateLimiter,
    validate({ body: markFailedSchema }),
    asyncHandler(controller.markFailed)
  );
  router.get(
    '/:id/invoice-pdf',
    validate({ params: paymentIdParamsSchema }),
    asyncHandler(controller.downloadInvoicePdf)
  );

  return router;
}

export function createAdminPaymentRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const controller = createPaymentController(deps);

  router.use(verifyTokenMiddleware, requireAdmin);

  router.get('/', asyncHandler(controller.listPayments));
  router.post(
    '/offline',
    validate({ body: offlinePaymentSchema }),
    asyncHandler(controller.recordOffline)
  );

  return router;
}
