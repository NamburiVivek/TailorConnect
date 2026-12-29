import { env } from '../config/env.js';
import { ApiError } from '../utils/apiResponse.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    code: 'ROUTE_NOT_FOUND',
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // Firebase Auth verification errors
  if (typeof err?.code === 'string' && err.code.startsWith('auth/')) {
    return res.status(401).json({
      success: false,
      code: 'INVALID_AUTH_TOKEN',
      message: 'Authentication token is invalid or expired.',
    });
  }

  const statusCode = Number(err?.statusCode) || 500;
  const payload = {
    success: false,
    code: 'INTERNAL_SERVER_ERROR',
    message: statusCode >= 500 && env.isProduction
      ? 'An unexpected server error occurred.'
      : err?.message || 'Internal Server Error',
  };

  if (!env.isProduction && err?.stack) {
    payload.stack = err.stack;
  }

  return res.status(statusCode).json(payload);
}
