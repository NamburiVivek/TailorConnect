import { Router } from 'express';
import { createAppointmentController } from '../controllers/appointmentController.js';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/apiResponse.js';
import {
  appointmentIdParamsSchema,
  createAppointmentSchema,
  slotsQuerySchema,
  updateAppointmentSchema,
  updateAvailabilitySchema,
} from '../validators/appointmentValidators.js';

export function createAppointmentRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const controller = createAppointmentController(deps);

  router.get('/availability', asyncHandler(controller.getAvailability));
  router.get(
    '/slots',
    validate({ query: slotsQuerySchema }),
    asyncHandler(controller.getSlots)
  );

  router.use(verifyTokenMiddleware);
  router.get('/', asyncHandler(controller.listAppointments));
  router.post(
    '/',
    validate({ body: createAppointmentSchema }),
    asyncHandler(controller.createAppointment)
  );
  router.patch(
    '/:id',
    validate({ params: appointmentIdParamsSchema, body: updateAppointmentSchema }),
    asyncHandler(controller.updateAppointment)
  );

  return router;
}

export function createAdminAppointmentRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const controller = createAppointmentController(deps);

  router.use(verifyTokenMiddleware, requireAdmin);

  router.get('/availability', asyncHandler(controller.getAvailability));
  router.put(
    '/availability',
    validate({ body: updateAvailabilitySchema }),
    asyncHandler(controller.updateAvailability)
  );
  router.get('/', asyncHandler(controller.listAppointments));
  router.post(
    '/',
    validate({ body: createAppointmentSchema }),
    asyncHandler(controller.createAppointment)
  );
  router.patch(
    '/:id',
    validate({ params: appointmentIdParamsSchema, body: updateAppointmentSchema }),
    asyncHandler(controller.updateAppointment)
  );

  return router;
}
