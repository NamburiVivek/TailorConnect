import { v2 as cloudinary } from 'cloudinary';
import { env, hasCloudinaryCredentials } from '../config/env.js';
import { ApiError } from '../utils/apiResponse.js';

let configured = false;

function ensureCloudinaryConfigured() {
  if (!hasCloudinaryCredentials()) {
    throw new ApiError(
      503,
      'Image storage provider (Cloudinary) is not configured on the server.',
      'STORAGE_UNCONFIGURED'
    );
  }
  if (!configured) {
    cloudinary.config({
      cloud_name: env.storage.cloudinary.cloudName,
      api_key: env.storage.cloudinary.apiKey,
      api_secret: env.storage.cloudinary.apiSecret,
      secure: true,
    });
    configured = true;
  }
}

export async function uploadImageToCloudinary(buffer, { folder = 'shape/uploads' } = {}) {
  ensureCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ width: 1600, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) {
          return reject(
            new ApiError(502, error.message || 'Cloudinary upload failed.', 'STORAGE_UPLOAD_FAILED')
          );
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
          provider: 'cloudinary',
        });
      }
    );
    stream.end(buffer);
  });
}

export async function deleteImageFromCloudinary(publicId) {
  if (!publicId) return { deleted: false };
  ensureCloudinaryConfigured();
  const result = await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  return { deleted: result?.result === 'ok', raw: result };
}
