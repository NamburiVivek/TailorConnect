import { z } from 'zod';
import { getFirestoreDb, isFirebaseAdminReady } from '../config/firebaseAdmin.js';
import {
  sendLoginOtp,
  sendRegistrationOtp,
  verifyLoginOtp,
  verifyRegistrationOtp,
} from '../services/otpService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const verifySessionBodySchema = z.object({
  portal: z.enum(['customer', 'admin']).optional(),
});

export const sendRegisterOtpSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  name: z.string().trim().min(1, 'Full name is required.').max(120),
  phone: z
    .string()
    .trim()
    .min(10, 'Please enter a valid contact number.')
    .max(30)
    .refine(
      (v) => {
        const digits = v.replace(/\D/g, '');
        return digits.length >= 10 && digits.length <= 15;
      },
      'Please enter a valid contact number (10–15 digits).'
    ),
});

export const verifyRegisterOtpSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  otp: z.string().trim().regex(/^\d{6}$/, 'OTP must be 6 digits.'),
});

export const sendLoginOtpSchema = z.object({
  name: z.string().trim().max(120).optional().default(''),
});

export function createAuthController(deps = {}) {
  const sendOtpSvc = deps.sendRegistrationOtp || sendRegistrationOtp;
  const verifyOtpSvc = deps.verifyRegistrationOtp || verifyRegistrationOtp;
  const sendLoginOtpSvc = deps.sendLoginOtp || sendLoginOtp;
  const verifyLoginOtpSvc = deps.verifyLoginOtp || verifyLoginOtp;

  return {
    async sendRegisterOtp(req, res) {
      const result = await sendOtpSvc(req.body);
      return sendSuccess(res, result, 'Verification OTP sent to your email.');
    },
    async verifyRegisterOtp(req, res) {
      const result = await verifyOtpSvc(req.body);
      return sendSuccess(res, result, 'Email OTP verified successfully.');
    },
    async sendLoginOtp(req, res) {
      const result = await sendLoginOtpSvc({
        uid: req.auth.uid,
        email: req.auth.email,
        name: req.body?.name || '',
      });
      return sendSuccess(res, result, 'Login OTP sent to your email.');
    },
    async verifyLoginOtp(req, res) {
      const result = await verifyLoginOtpSvc(req.body);
      return sendSuccess(res, result, 'Login OTP verified successfully.');
    },
  };
}

/**
 * Returns the authenticated caller's verified identity, role, and Firestore user profile if present.
 */
export async function getSessionIdentity(req, res) {
  let profile = null;

  if (isFirebaseAdminReady()) {
    const db = getFirestoreDb();
    const userSnap = await db.collection('users').doc(req.auth.uid).get();
    if (userSnap.exists) {
      const data = userSnap.data();
      // Never expose admin-only internal notes to customer callers
      const { internalNotes: _hidden, ...safeData } = data;
      profile = req.auth.role === 'admin' ? data : safeData;
    }
  }

  return sendSuccess(
    res,
    {
      uid: req.auth.uid,
      email: req.auth.email,
      emailVerified: req.auth.emailVerified,
      role: req.auth.role,
      profile,
    },
    'Session verified'
  );
}

/**
 * Admin-only verification endpoint used by the Admin Login flow after Firebase Auth sign-in.
 */
export async function verifyAdminAccess(req, res) {
  return sendSuccess(
    res,
    {
      uid: req.auth.uid,
      email: req.auth.email,
      role: req.auth.role,
      authorized: true,
    },
    'Admin role verified'
  );
}
