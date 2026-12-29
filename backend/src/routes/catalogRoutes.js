import { Router } from 'express';
import { createCatalogController } from '../controllers/catalogController.js';
import { requireAdmin } from '../middleware/auth.js';
import { strictRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/apiResponse.js';
import {
  createCategorySchema,
  createEnquirySchema,
  createFabricSchema,
  createProductSchema,
  idParamsSchema,
  updateCategorySchema,
  updateFabricSchema,
  updateProductSchema,
} from '../validators/catalogValidators.js';

export function createPublicCatalogRouter(deps = {}) {
  const router = Router();
  const controller = createCatalogController(deps);

  router.get('/categories', asyncHandler(controller.getPublicCategories));
  router.get('/products', asyncHandler(controller.getPublicProducts));
  router.get('/fabrics', asyncHandler(controller.getPublicFabrics));
  router.get('/services', asyncHandler(controller.getPublicServices));

  return router;
}

export function createEnquiryRouter(deps = {}) {
  const router = Router();
  const controller = createCatalogController(deps);

  router.post(
    '/',
    strictRateLimiter,
    validate({ body: createEnquirySchema }),
    asyncHandler(controller.submitEnquiry)
  );

  return router;
}

export function createAdminCatalogRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const controller = createCatalogController(deps);

  router.use(verifyTokenMiddleware, requireAdmin);

  router.get('/categories', asyncHandler(controller.getAdminCategories));
  router.post(
    '/categories',
    validate({ body: createCategorySchema }),
    asyncHandler(controller.createAdminCategory)
  );
  router.patch(
    '/categories/:id',
    validate({ params: idParamsSchema, body: updateCategorySchema }),
    asyncHandler(controller.updateAdminCategory)
  );

  router.get('/products', asyncHandler(controller.getAdminProducts));
  router.post(
    '/products',
    validate({ body: createProductSchema }),
    asyncHandler(controller.createAdminProduct)
  );
  router.patch(
    '/products/:id',
    validate({ params: idParamsSchema, body: updateProductSchema }),
    asyncHandler(controller.updateAdminProduct)
  );
  router.post(
    '/products/:id/duplicate',
    validate({ params: idParamsSchema }),
    asyncHandler(controller.duplicateAdminProduct)
  );

  router.get('/fabrics', asyncHandler(controller.getAdminFabrics));
  router.post(
    '/fabrics',
    validate({ body: createFabricSchema }),
    asyncHandler(controller.createAdminFabric)
  );
  router.patch(
    '/fabrics/:id',
    validate({ params: idParamsSchema, body: updateFabricSchema }),
    asyncHandler(controller.updateAdminFabric)
  );

  router.get('/enquiries', asyncHandler(controller.getAdminEnquiries));

  return router;
}
