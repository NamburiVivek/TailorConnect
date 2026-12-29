import { Router } from 'express';
import { createCustomerAccountController } from '../controllers/customerAccountController.js';
import { strictRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/apiResponse.js';
import {
  onboardCustomerSchema,
  toggleFavouriteParamsSchema,
  updateCustomerProfileSchema,
} from '../validators/customerValidators.js';

export function createCustomerAccountRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const controller = createCustomerAccountController(deps);

  router.post(
    '/onboard',
    strictRateLimiter,
    verifyTokenMiddleware,
    validate({ body: onboardCustomerSchema }),
    asyncHandler(controller.onboardCustomer)
  );

  router.get('/profile', verifyTokenMiddleware, asyncHandler(controller.getProfile));

  router.patch(
    '/profile',
    verifyTokenMiddleware,
    validate({ body: updateCustomerProfileSchema }),
    asyncHandler(controller.updateProfile)
  );

  router.post(
    '/favourites/:designId/toggle',
    verifyTokenMiddleware,
    validate({ params: toggleFavouriteParamsSchema }),
    asyncHandler(controller.toggleFavourite)
  );

  router.get('/export', verifyTokenMiddleware, asyncHandler(controller.exportData));
  router.post(
    '/delete-request',
    strictRateLimiter,
    verifyTokenMiddleware,
    asyncHandler(controller.requestDeletion)
  );

  return router;
}
