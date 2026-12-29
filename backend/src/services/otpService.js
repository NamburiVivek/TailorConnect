import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { admin, getAdminAuth, getFirestoreDb, isFirebaseAdminReady } from '../config/firebaseAdmin.js';
import { ApiError } from '../utils/apiResponse.js';
import { sendLoginOtpEmail, sendRegistrationOtpEmail, sendTransactionalEmail } from './emailService.js';

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
const VERIFIED_TOKEN_TTL_MS = 20 * 60 * 1000; // 20 minutes to finish Steps 2 & 3
const MAX_OTP_ATTEMPTS = 5;

function normalizeEmail(email = '') {
  return String(email).trim().toLowerCase();
}

function getOtpSecret() {
  return env.firebase.privateKey || env.resend.apiKey || env.razorpay.keySecret || 'shape-otp-secret';
}

function hashValue(email, value) {
  return crypto
    .createHmac('sha256', getOtpSecret())
    .update(`${normalizeEmail(email)}:${String(value)}`)
    .digest('hex');
}

function safeEqualHex(hexA, hexB) {
  if (!hexA || !hexB || hexA.length !== hexB.length) return false;
  return crypto.timingSafeEqual(Buffer.from(hexA, 'utf8'), Buffer.from(hexB, 'utf8'));
}

export async function sendRegistrationOtp(
  { email, name = '', phone = '' },
  {
    dbOverride = null,
    adminAuthOverride = null,
    emailSender = sendTransactionalEmail,
  } = {}
) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new ApiError(400, 'Please enter a valid email address.', 'INVALID_EMAIL');
  }

  const db = dbOverride || getFirestoreDb();

  // Prevent issuing registration OTP if an active non-orphaned account already exists.
  // If a customer doc was deleted from Firestore (no users/{uid} doc and not admin), allow OTP verification
  // and clean up the orphaned Firebase Auth record upon verified OTP.
  const authClient = adminAuthOverride || (isFirebaseAdminReady() ? getAdminAuth() : null);
  if (authClient) {
    let existingUser = null;
    try {
      existingUser = await authClient.getUserByEmail(normalizedEmail);
    } catch (err) {
      if (err?.code && err.code !== 'auth/user-not-found') {
        throw err;
      }
    }
    if (existingUser) {
      const existingFsUser = await db.collection('users').doc(existingUser.uid).get();
      const isProtectedAdmin =
        Boolean(existingUser.customClaims?.admin) ||
        normalizedEmail === String(env.initialAdminEmail || '').trim().toLowerCase();
      if (existingFsUser.exists || isProtectedAdmin) {
        throw new ApiError(
          409,
          'An account with this email already exists. Please sign in instead.',
          'EMAIL_ALREADY_EXISTS'
        );
      }
    }
  }

  const ref = db.collection('email_otps').doc(normalizedEmail);
  const existingSnap = await ref.get();
  const nowMs = Date.now();

  if (existingSnap.exists) {
    const prev = existingSnap.data();
    if (prev.resendAfterMs && nowMs < prev.resendAfterMs) {
      const waitSec = Math.ceil((prev.resendAfterMs - nowMs) / 1000);
      throw new ApiError(
        429,
        `Please wait ${waitSec} second(s) before requesting another OTP.`,
        'OTP_COOLDOWN'
      );
    }
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashValue(normalizedEmail, otp);

  let deliveryResult;
  try {
    deliveryResult = await sendRegistrationOtpEmail(
      { to: normalizedEmail, name: String(name || '').trim(), otp },
      emailSender
    );
  } catch (err) {
    throw new ApiError(
      400,
      err?.message || 'Could not deliver verification OTP email.',
      'OTP_EMAIL_FAILED'
    );
  }

  if (!deliveryResult?.sent) {
    if (deliveryResult?.skippedReason === 'FROM_EMAIL_INVALID') {
      throw new ApiError(
        503,
        'Mail sender is not configured properly. Set RESEND_FROM_EMAIL to a valid sender email (for example: SHAPE Atelier <onboarding@resend.dev>).',
        'EMAIL_SENDER_INVALID'
      );
    }
    throw new ApiError(
      503,
      'Email service is not configured on the server yet.',
      'EMAIL_UNCONFIGURED'
    );
  }

  await ref.set({
    email: normalizedEmail,
    name: String(name || '').trim(),
    phone: String(phone || '').trim(),
    otpHash,
    expiresAtMs: nowMs + OTP_TTL_MS,
    resendAfterMs: nowMs + OTP_RESEND_COOLDOWN_MS,
    attempts: 0,
    verified: false,
    verificationTokenHash: '',
    verifiedExpiresAtMs: 0,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return {
    email: normalizedEmail,
    expiresInSeconds: OTP_TTL_MS / 1000,
    cooldownSeconds: OTP_RESEND_COOLDOWN_MS / 1000,
  };
}

export async function verifyRegistrationOtp(
  { email, otp },
  { dbOverride = null, adminAuthOverride = null } = {}
) {
  const normalizedEmail = normalizeEmail(email);
  const code = String(otp || '').trim();
  if (!/^\d{6}$/.test(code)) {
    throw new ApiError(400, 'Please enter a valid 6-digit OTP.', 'INVALID_OTP_FORMAT');
  }

  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('email_otps').doc(normalizedEmail);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new ApiError(400, 'No active OTP found for this email. Please request a new OTP.', 'OTP_NOT_FOUND');
  }

  const record = snap.data();
  const nowMs = Date.now();
  if (!record.expiresAtMs || nowMs > record.expiresAtMs) {
    throw new ApiError(400, 'This OTP has expired. Please request a new OTP.', 'OTP_EXPIRED');
  }

  const attempts = Number(record.attempts || 0);
  if (attempts >= MAX_OTP_ATTEMPTS) {
    throw new ApiError(
      429,
      'Too many invalid OTP attempts. Please request a new OTP.',
      'OTP_TOO_MANY_ATTEMPTS'
    );
  }

  const providedHash = hashValue(normalizedEmail, code);
  if (!safeEqualHex(providedHash, record.otpHash)) {
    const nextAttempts = attempts + 1;
    await ref.set({ attempts: nextAttempts }, { merge: true });
    const left = Math.max(0, MAX_OTP_ATTEMPTS - nextAttempts);
    throw new ApiError(
      400,
      left > 0
        ? `Invalid OTP code. ${left} attempt(s) remaining.`
        : 'Too many invalid OTP attempts. Please request a new OTP.',
      'INVALID_OTP'
    );
  }

  const verificationToken = crypto.randomUUID();
  const verificationTokenHash = hashValue(normalizedEmail, verificationToken);

  // If an orphaned non-admin Firebase Auth record exists without a Firestore profile doc
  // (e.g., deleted from Firestore Console), remove it now that email ownership is OTP-verified.
  const authClient = adminAuthOverride || (isFirebaseAdminReady() ? getAdminAuth() : null);
  if (authClient) {
    let existingUser = null;
    try {
      existingUser = await authClient.getUserByEmail(normalizedEmail);
    } catch (err) {
      if (err?.code && err.code !== 'auth/user-not-found') {
        throw err;
      }
    }
    if (existingUser) {
      const existingFsUser = await db.collection('users').doc(existingUser.uid).get();
      const isProtectedAdmin =
        Boolean(existingUser.customClaims?.admin) ||
        normalizedEmail === String(env.initialAdminEmail || '').trim().toLowerCase();
      if (!existingFsUser.exists && !isProtectedAdmin) {
        await authClient.deleteUser(existingUser.uid);
      }
    }
  }

  await ref.set(
    {
      verified: true,
      verificationTokenHash,
      verifiedExpiresAtMs: nowMs + VERIFIED_TOKEN_TTL_MS,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return {
    email: normalizedEmail,
    verified: true,
    verificationToken,
  };
}

export async function consumeRegistrationOtpToken(
  { email, verificationToken },
  dbOverride = null
) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || !verificationToken) return false;

  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('email_otps').doc(normalizedEmail);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new ApiError(400, 'Email OTP verification expired or not found. Please verify again.', 'OTP_TOKEN_INVALID');
  }

  const record = snap.data();
  const expectedHash = hashValue(normalizedEmail, verificationToken);
  if (
    !record.verified ||
    !safeEqualHex(expectedHash, record.verificationTokenHash) ||
    Date.now() > Number(record.verifiedExpiresAtMs || 0)
  ) {
    throw new ApiError(400, 'Invalid or expired email OTP verification.', 'OTP_TOKEN_INVALID');
  }

  await ref.delete().catch(() => {});
  return true;
}

export async function sendLoginOtp(
  { uid, email, name = '' },
  { dbOverride = null, emailSender = sendTransactionalEmail } = {}
) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new ApiError(400, 'Please enter a valid email address.', 'INVALID_EMAIL');
  }

  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('login_otps').doc(normalizedEmail);
  const existingSnap = await ref.get();
  const nowMs = Date.now();

  if (existingSnap.exists) {
    const prev = existingSnap.data();
    if (prev.resendAfterMs && nowMs < prev.resendAfterMs) {
      const waitSec = Math.ceil((prev.resendAfterMs - nowMs) / 1000);
      throw new ApiError(
        429,
        `Please wait ${waitSec} second(s) before requesting another OTP.`,
        'OTP_COOLDOWN'
      );
    }
  }

  let displayName = String(name || '').trim();
  if (!displayName && uid) {
    const userSnap = await db.collection('users').doc(uid).get().catch(() => null);
    if (userSnap?.exists) {
      displayName = userSnap.data()?.name || '';
    }
  }

  const otp = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashValue(normalizedEmail, otp);

  let deliveryResult;
  try {
    deliveryResult = await sendLoginOtpEmail(
      { to: normalizedEmail, name: displayName, otp },
      emailSender
    );
  } catch (err) {
    throw new ApiError(
      400,
      err?.message || 'Could not deliver login OTP email.',
      'OTP_EMAIL_FAILED'
    );
  }

  if (!deliveryResult?.sent) {
    if (deliveryResult?.skippedReason === 'FROM_EMAIL_INVALID') {
      throw new ApiError(
        503,
        'Mail sender is not configured properly. Set RESEND_FROM_EMAIL to a valid sender email (for example: SHAPE Atelier <onboarding@resend.dev>).',
        'EMAIL_SENDER_INVALID'
      );
    }
    throw new ApiError(
      503,
      'Email service is not configured on the server yet.',
      'EMAIL_UNCONFIGURED'
    );
  }

  await ref.set({
    uid: uid || '',
    email: normalizedEmail,
    otpHash,
    expiresAtMs: nowMs + OTP_TTL_MS,
    resendAfterMs: nowMs + OTP_RESEND_COOLDOWN_MS,
    attempts: 0,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return {
    email: normalizedEmail,
    expiresInSeconds: OTP_TTL_MS / 1000,
    cooldownSeconds: OTP_RESEND_COOLDOWN_MS / 1000,
  };
}

export async function verifyLoginOtp(
  { email, otp },
  { dbOverride = null } = {}
) {
  const normalizedEmail = normalizeEmail(email);
  const code = String(otp || '').trim();
  if (!/^\d{6}$/.test(code)) {
    throw new ApiError(400, 'Please enter a valid 6-digit OTP.', 'INVALID_OTP_FORMAT');
  }

  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('login_otps').doc(normalizedEmail);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new ApiError(400, 'No active login OTP found. Please request a new OTP.', 'OTP_NOT_FOUND');
  }

  const record = snap.data();
  const nowMs = Date.now();
  if (!record.expiresAtMs || nowMs > record.expiresAtMs) {
    throw new ApiError(400, 'This OTP has expired. Please request a new OTP.', 'OTP_EXPIRED');
  }

  const attempts = Number(record.attempts || 0);
  if (attempts >= MAX_OTP_ATTEMPTS) {
    throw new ApiError(
      429,
      'Too many invalid OTP attempts. Please request a new OTP.',
      'OTP_TOO_MANY_ATTEMPTS'
    );
  }

  const providedHash = hashValue(normalizedEmail, code);
  if (!safeEqualHex(providedHash, record.otpHash)) {
    const nextAttempts = attempts + 1;
    await ref.set({ attempts: nextAttempts }, { merge: true });
    const left = Math.max(0, MAX_OTP_ATTEMPTS - nextAttempts);
    throw new ApiError(
      400,
      left > 0
        ? `Invalid OTP code. ${left} attempt(s) remaining.`
        : 'Too many invalid OTP attempts. Please request a new OTP.',
      'INVALID_OTP'
    );
  }

  await ref.delete().catch(() => {});
  return {
    email: normalizedEmail,
    verified: true,
  };
}
