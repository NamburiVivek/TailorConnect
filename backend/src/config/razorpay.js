import Razorpay from 'razorpay';
import { env, hasRazorpayCredentials } from './env.js';
import { ApiError } from '../utils/apiResponse.js';

let clientInstance = null;

export function getRazorpayClient() {
  if (!hasRazorpayCredentials()) {
    throw new ApiError(
      503,
      'Razorpay payment gateway credentials are not configured on the server.',
      'RAZORPAY_UNCONFIGURED'
    );
  }
  if (!clientInstance) {
    clientInstance = new Razorpay({
      key_id: env.razorpay.keyId,
      key_secret: env.razorpay.keySecret,
    });
  }
  return clientInstance;
}
