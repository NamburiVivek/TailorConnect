import admin from 'firebase-admin';
import { env, hasFirebaseAdminCredentials } from './env.js';

let initializedApp = null;

/**
 * Lazily initializes Firebase Admin SDK using service account credentials.
 * Returns null if credentials are not yet configured so health checks and unit
 * tests can inspect readiness without crashing on import.
 */
export function getFirebaseAdminApp() {
  if (initializedApp) return initializedApp;
  if (admin.apps.length > 0) {
    initializedApp = admin.apps[0];
    return initializedApp;
  }
  if (!hasFirebaseAdminCredentials()) {
    return null;
  }

  initializedApp = admin.initializeApp({
    credential: admin.credential.cert({
      projectId: env.firebase.projectId,
      clientEmail: env.firebase.clientEmail,
      privateKey: env.firebase.privateKey,
    }),
    projectId: env.firebase.projectId,
  });

  return initializedApp;
}

export function isFirebaseAdminReady() {
  return Boolean(getFirebaseAdminApp());
}

export function getAdminAuth() {
  const app = getFirebaseAdminApp();
  if (!app) {
    throw new Error('Firebase Admin SDK is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.');
  }
  return admin.auth(app);
}

export function getFirestoreDb() {
  const app = getFirebaseAdminApp();
  if (!app) {
    throw new Error('Firebase Admin SDK is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.');
  }
  return admin.firestore(app);
}

export { admin };
