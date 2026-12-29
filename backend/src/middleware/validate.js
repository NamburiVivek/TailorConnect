import { ApiError } from '../utils/apiResponse.js';

/**
 * Validates req.body, req.query, and/or req.params against Zod schemas.
 */
export function validate(schemas = {}) {
  return (req, _res, next) => {
    const errors = [];

    for (const key of ['params', 'query', 'body']) {
      if (!schemas[key]) continue;
      const result = schemas[key].safeParse(req[key]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            location: key,
            path: issue.path.join('.') || key,
            message: issue.message,
          });
        }
      } else {
        req[key] = result.data;
      }
    }

    if (errors.length > 0) {
      return next(new ApiError(400, 'Request validation failed.', 'VALIDATION_ERROR', errors));
    }

    return next();
  };
}
