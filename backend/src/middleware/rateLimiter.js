import rateLimit from 'express-rate-limit';

/**
 * Baseline rate limiter for general REST endpoints.
 */
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many requests. Please try again shortly.',
  },
});

/**
 * Stricter limiter for auth verification, public contact enquiries, and payment endpoints.
 */
export const strictRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many sensitive requests. Please wait before retrying.',
  },
});
