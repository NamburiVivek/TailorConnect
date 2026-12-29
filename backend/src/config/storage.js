import { env } from '../config/env.js';
import {
  deleteImageFromCloudinary,
  uploadImageToCloudinary,
} from '../providers/cloudinaryProvider.js';
import { ApiError } from '../utils/apiResponse.js';

const PROVIDERS = {
  cloudinary: {
    uploadImage: uploadImageToCloudinary,
    deleteImage: deleteImageFromCloudinary,
  },
};

export function getStorageProvider(providerName = env.storage.provider) {
  const provider = PROVIDERS[providerName];
  if (!provider) {
    throw new ApiError(500, `Unsupported storage provider: ${providerName}`, 'STORAGE_PROVIDER_INVALID');
  }
  return provider;
}
