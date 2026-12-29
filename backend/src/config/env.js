import dotenv from 'dotenv';

dotenv.config();

const rawOrigins = process.env.FRONTEND_URL || 'http://localhost:5173';
const vercelHosts = [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
]
  .filter(Boolean)
  .map((host) => (host.startsWith('http') ? host : `https://${host}`));

const configuredOrigins = Array.from(
  new Set([
    ...rawOrigins
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    ...vercelHosts,
  ])
);

function normalizePrivateKey(raw = '') {
  let key = String(raw).trim();
  // Strip accidental trailing comma from JSON copy-paste
  if (key.endsWith(',')) key = key.slice(0, -1).trim();
  // Strip surrounding double/single quotes if present after dotenv
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1);
  }
  return key.replace(/\\n/g, '\n');
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  frontendOrigins: configuredOrigins,
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID || '',
    clientEmail: (process.env.FIREBASE_CLIENT_EMAIL || '').replace(/,\s*$/, '').trim(),
    privateKey: normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY || ''),
  },
  initialAdminEmail: (process.env.INITIAL_ADMIN_EMAIL || '').toLowerCase(),
  storage: {
    provider: process.env.STORAGE_PROVIDER || 'cloudinary',
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
      apiKey: process.env.CLOUDINARY_API_KEY || '',
      apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    },
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || '',
    keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },
  resend: {
    apiKey: process.env.RESEND_API_KEY || '',
    fromEmail: process.env.RESEND_FROM_EMAIL || '',
  },
};

export function hasRazorpayCredentials() {
  return Boolean(env.razorpay.keyId && env.razorpay.keySecret);
}

export function hasResendCredentials() {
  return Boolean(env.resend.apiKey);
}

export function hasCloudinaryCredentials() {
  const c = env.storage.cloudinary;
  return Boolean(c.cloudName && c.apiKey && c.apiSecret);
}

export function hasFirebaseAdminCredentials() {
  return Boolean(
    env.firebase.projectId && env.firebase.clientEmail && env.firebase.privateKey
  );
}
