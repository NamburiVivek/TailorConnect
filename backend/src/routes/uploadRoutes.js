import multer from 'multer';
import { Router } from 'express';
import { getStorageProvider } from '../config/storage.js';
import { strictRateLimiter } from '../middleware/rateLimiter.js';
import { ApiError, asyncHandler, sendCreated } from '../utils/apiResponse.js';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB (well inside Cloudinary 10 MB free limit)

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new ApiError(400, 'Only JPEG, PNG, and WebP images are supported.', 'INVALID_FILE_TYPE'));
    }
    return cb(null, true);
  },
});

export function createUploadRouter(verifyTokenMiddleware, deps = {}) {
  const router = Router();
  const storageProvider = deps.storageProvider || getStorageProvider();

  router.post(
    '/image',
    strictRateLimiter,
    verifyTokenMiddleware,
    (req, res, next) => {
      upload.single('image')(req, res, (err) => {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            return next(new ApiError(400, 'Image size must not exceed 5 MB.', 'FILE_TOO_LARGE'));
          }
          return next(new ApiError(400, err.message, 'UPLOAD_ERROR'));
        }
        return next(err);
      });
    },
    asyncHandler(async (req, res) => {
      if (!req.file || !req.file.buffer) {
        throw new ApiError(400, 'Image file field ("image") is required.', 'FILE_MISSING');
      }

      const purpose = String(req.body?.purpose || 'reference').toLowerCase();
      const adminOnlyPurposes = new Set(['product', 'design', 'fabric', 'banner']);
      if (adminOnlyPurposes.has(purpose) && req.auth.role !== 'admin') {
        throw new ApiError(403, 'Only admins can upload catalog media.', 'FORBIDDEN');
      }

      const folder = adminOnlyPurposes.has(purpose)
        ? `shape/catalog/${purpose}`
        : `shape/customers/${req.auth.uid}/${purpose === 'avatar' ? 'avatar' : 'references'}`;

      const asset = await storageProvider.uploadImage(req.file.buffer, {
        folder,
        mimeType: req.file.mimetype,
      });

      return sendCreated(res, asset, 'Image uploaded successfully');
    })
  );

  return router;
}
