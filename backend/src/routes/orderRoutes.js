import { Router } from 'express';
import { createOrderController } from '../controllers/orderController.js';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/apiResponse.js';
import {
  bulkAdvanceSchema,
  createCustomerOrderSchema,
  createWalkInOrderSchema,
  orderIdParamsSchema,
  orderMessageSchema,
  updateAdminOrderSchema,
} from '../validators/orderValidators.js';

export function createOrderRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const controller = createOrderController(deps);

  router.use(verifyTokenMiddleware);

  router.get('/', asyncHandler(controller.listOrders));
  router.post(
    '/',
    validate({ body: createCustomerOrderSchema }),
    asyncHandler(controller.createOrder)
  );
  router.get(
    '/:id',
    validate({ params: orderIdParamsSchema }),
    asyncHandler(controller.getOrder)
  );
  router.post(
    '/:id/messages',
    validate({ params: orderIdParamsSchema, body: orderMessageSchema }),
    asyncHandler(controller.addMessage)
  );

  return router;
}

export function createAdminOrderRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const controller = createOrderController(deps);

  router.use(verifyTokenMiddleware, requireAdmin);

  router.get('/', asyncHandler(controller.listAdminOrders));
  router.post(
    '/',
    validate({ body: createWalkInOrderSchema }),
    asyncHandler(controller.createWalkInOrder)
  );
  router.post(
    '/bulk-advance',
    validate({ body: bulkAdvanceSchema }),
    asyncHandler(controller.bulkAdvance)
  );
  router.patch(
    '/:id',
    validate({ params: orderIdParamsSchema, body: updateAdminOrderSchema }),
    asyncHandler(controller.updateAdminOrder)
  );

  return router;
}
