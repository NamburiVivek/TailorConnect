import { Router } from 'express';
import { createAddressController } from '../controllers/addressController.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/apiResponse.js';
import {
  addressIdParamsSchema,
  createAddressSchema,
  updateAddressSchema,
} from '../validators/addressValidators.js';

export function createAddressRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const controller = createAddressController(deps);

  router.use(verifyTokenMiddleware);

  router.get('/', asyncHandler(controller.listAddresses));
  router.post('/', validate({ body: createAddressSchema }), asyncHandler(controller.createAddress));
  router.patch(
    '/:id',
    validate({ params: addressIdParamsSchema, body: updateAddressSchema }),
    asyncHandler(controller.updateAddress)
  );
  router.delete(
    '/:id',
    validate({ params: addressIdParamsSchema }),
    asyncHandler(controller.deleteAddress)
  );

  return router;
}
