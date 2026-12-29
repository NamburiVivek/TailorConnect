import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { verifyFirebaseToken } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { createPaymentController } from './controllers/paymentController.js';
import { createAddressRouter } from './routes/addressRoutes.js';
import {
  createAdminAppointmentRouter,
  createAppointmentRouter,
} from './routes/appointmentRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import {
  createAdminCatalogRouter,
  createEnquiryRouter,
  createPublicCatalogRouter,
} from './routes/catalogRoutes.js';
import { createCustomerAccountRouter } from './routes/customerAccountRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import { createMeasurementRouter } from './routes/measurementRoutes.js';
import {
  createAdminOpsRouter,
  createNotificationRouter,
  createReviewRouter,
} from './routes/opsRoutes.js';
import { createAdminOrderRouter, createOrderRouter } from './routes/orderRoutes.js';
import {
  createAdminPaymentRouter,
  createPaymentRouter,
} from './routes/paymentRoutes.js';
import {
  createAdminQuotationRouter,
  createQuotationRouter,
} from './routes/quotationRoutes.js';
import { createUploadRouter } from './routes/uploadRoutes.js';
import { asyncHandler } from './utils/apiResponse.js';

/**
 * Builds the Express application. Accepts optional dependency overrides for testing.
 */
export function createApp(options = {}) {
  const app = express();
  const tokenMiddleware = options.verifyFirebaseToken || verifyFirebaseToken;

  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.frontendOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS policy.`));
      },
      credentials: true,
    })
  );

  // Razorpay Webhook must receive raw body before express.json() parses it
  const paymentCtrl = createPaymentController(options.paymentDeps);
  app.post(
    '/api/payments/webhook',
    express.raw({ type: 'application/json' }),
    asyncHandler(paymentCtrl.webhook)
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use('/api', apiRateLimiter);

  app.get('/', (_req, res) => {
    res.json({
      success: true,
      service: 'shape-backend',
      message: 'SHAPE API server is running. Check /api/health or open the website at http://localhost:5173',
      healthEndpoint: '/api/health',
    });
  });

  app.get('/api', (_req, res) => {
    res.json({
      success: true,
      service: 'shape-backend',
      message: 'SHAPE API is running. Check /api/health',
      healthEndpoint: '/api/health',
    });
  });

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', createAuthRouter(tokenMiddleware, options.otpDeps));
  app.use('/api/catalog', createPublicCatalogRouter(options.catalogDeps));
  app.use('/api/enquiries', createEnquiryRouter(options.catalogDeps));
  app.use('/api/admin/orders', createAdminOrderRouter(tokenMiddleware, options.orderDeps));
  app.use(
    '/api/admin/quotations',
    createAdminQuotationRouter(tokenMiddleware, options.quotationDeps)
  );
  app.use(
    '/api/admin/appointments',
    createAdminAppointmentRouter(tokenMiddleware, options.appointmentDeps)
  );
  app.use(
    '/api/admin/payments',
    createAdminPaymentRouter(tokenMiddleware, options.paymentDeps)
  );
  app.use('/api/admin', createAdminOpsRouter(tokenMiddleware, options.opsDeps));
  app.use('/api/admin', createAdminCatalogRouter(tokenMiddleware, options.catalogDeps));
  app.use('/api/customers', createCustomerAccountRouter(tokenMiddleware, options.customerDeps));
  app.use('/api/addresses', createAddressRouter(tokenMiddleware, options.addressDeps));
  app.use('/api/appointments', createAppointmentRouter(tokenMiddleware, options.appointmentDeps));
  app.use('/api/measurements', createMeasurementRouter(tokenMiddleware, options.measurementDeps));
  app.use('/api/orders', createOrderRouter(tokenMiddleware, options.orderDeps));
  app.use('/api/quotations', createQuotationRouter(tokenMiddleware, options.quotationDeps));
  app.use('/api/payments', createPaymentRouter(tokenMiddleware, options.paymentDeps));
  app.use('/api/reviews', createReviewRouter(tokenMiddleware, options.opsDeps));
  app.use('/api/notifications', createNotificationRouter(tokenMiddleware, options.opsDeps));
  app.use('/api/uploads', createUploadRouter(tokenMiddleware, options.uploadDeps));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
