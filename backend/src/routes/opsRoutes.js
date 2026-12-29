import { Router } from 'express';
import { createOpsController } from '../controllers/opsController.js';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/apiResponse.js';
import { idParamsSchema } from '../validators/catalogValidators.js';
import {
  createAdminCustomerSchema,
  createInventoryItemSchema,
  createReviewSchema,
  moderateReviewSchema,
  sendNotificationSchema,
  shopSettingsSchema,
  stockMovementSchema,
} from '../validators/opsValidators.js';

export function createReviewRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const ctrl = createOpsController(deps);

  router.get('/', asyncHandler(ctrl.getPublicReviews));
  router.post(
    '/',
    verifyTokenMiddleware,
    validate({ body: createReviewSchema }),
    asyncHandler(ctrl.submitReview)
  );

  return router;
}

export function createNotificationRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const ctrl = createOpsController(deps);

  router.use(verifyTokenMiddleware);
  router.get('/', asyncHandler(ctrl.listNotifications));

  return router;
}

export function createAdminOpsRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const ctrl = createOpsController(deps);

  router.use(verifyTokenMiddleware, requireAdmin);

  // Dashboard & Reports
  router.get('/dashboard', asyncHandler(ctrl.getDashboard));
  router.get('/reports', asyncHandler(ctrl.getDashboard));

  // Settings
  router.get('/settings', asyncHandler(ctrl.getShopSettings));
  router.put(
    '/settings',
    validate({ body: shopSettingsSchema }),
    asyncHandler(ctrl.saveShopSettings)
  );

  // Customers
  router.get('/customers', asyncHandler(ctrl.getCustomers));
  router.post(
    '/customers',
    validate({ body: createAdminCustomerSchema }),
    asyncHandler(ctrl.addCustomer)
  );
  router.patch(
    '/customers/:id/toggle-active',
    validate({ params: idParamsSchema }),
    asyncHandler(ctrl.toggleCustomerActive)
  );

  // Inventory
  router.get('/inventory', asyncHandler(ctrl.getInventory));
  router.post(
    '/inventory',
    validate({ body: createInventoryItemSchema }),
    asyncHandler(ctrl.addInventoryItem)
  );
  router.post(
    '/inventory/:id/movement',
    validate({ params: idParamsSchema, body: stockMovementSchema }),
    asyncHandler(ctrl.moveInventoryStock)
  );

  // Reviews
  router.get('/reviews', asyncHandler(ctrl.getAdminReviews));
  router.patch(
    '/reviews/:id',
    validate({ params: idParamsSchema, body: moderateReviewSchema }),
    asyncHandler(ctrl.moderateReview)
  );
  router.delete(
    '/reviews/:id',
    validate({ params: idParamsSchema }),
    asyncHandler(ctrl.deleteReview)
  );

  // Notifications
  router.get('/notifications', asyncHandler(ctrl.listNotifications));
  router.post(
    '/notifications/send',
    validate({ body: sendNotificationSchema }),
    asyncHandler(ctrl.sendNotification)
  );

  return router;
}
