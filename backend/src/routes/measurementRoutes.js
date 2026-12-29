import { Router } from 'express';
import { createMeasurementController } from '../controllers/measurementController.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/apiResponse.js';
import {
  createMeasurementSchema,
  measurementIdParamsSchema,
  updateMeasurementSchema,
} from '../validators/measurementValidators.js';

export function createMeasurementRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const controller = createMeasurementController(deps);

  router.use(verifyTokenMiddleware);

  router.get('/', asyncHandler(controller.listMeasurements));
  router.post(
    '/',
    validate({ body: createMeasurementSchema }),
    asyncHandler(controller.createMeasurement)
  );
  router.patch(
    '/:id',
    validate({ params: measurementIdParamsSchema, body: updateMeasurementSchema }),
    asyncHandler(controller.updateMeasurement)
  );
  router.patch(
    '/:id/current',
    validate({ params: measurementIdParamsSchema }),
    asyncHandler(controller.setCurrentMeasurement)
  );

  return router;
}
