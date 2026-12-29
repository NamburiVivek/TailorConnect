import { Router } from 'express';
import {
  createAuthController,
  getSessionIdentity,
  sendLoginOtpSchema,
  sendRegisterOtpSchema,
  verifyAdminAccess,
  verifyRegisterOtpSchema,
  verifySessionBodySchema,
} from '../controllers/authController.js';
import { requireAdmin } from '../middleware/auth.js';
import { strictRateLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/apiResponse.js';

export function createAuthRouter(verifyTokenMiddleware, otpDeps = {}) {
  const router = Router();
  const authCtrl = createAuthController(otpDeps);

  router.use(strictRateLimiter);
  router.post(
    '/register-otp/send',
    validate({ body: sendRegisterOtpSchema }),
    asyncHandler(authCtrl.sendRegisterOtp)
  );
  router.post(
    '/register-otp/verify',
    validate({ body: verifyRegisterOtpSchema }),
    asyncHandler(authCtrl.verifyRegisterOtp)
  );
  router.post(
    '/login-otp/send',
    verifyTokenMiddleware,
    validate({ body: sendLoginOtpSchema }),
    asyncHandler(authCtrl.sendLoginOtp)
  );
  router.post(
    '/login-otp/verify',
    validate({ body: verifyRegisterOtpSchema }),
    asyncHandler(authCtrl.verifyLoginOtp)
  );
  router.get('/me', verifyTokenMiddleware, asyncHandler(getSessionIdentity));
  router.post(
    '/verify-session',
    verifyTokenMiddleware,
    validate({ body: verifySessionBodySchema }),
    asyncHandler(getSessionIdentity)
  );
  router.get('/admin-check', verifyTokenMiddleware, requireAdmin, asyncHandler(verifyAdminAccess));

  return router;
}
