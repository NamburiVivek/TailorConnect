import { env } from '../config/env.js';
import { admin, getAdminAuth, getFirestoreDb, isFirebaseAdminReady } from '../config/firebaseAdmin.js';

/**
 * Assigns protected admin custom claims strictly to the configured INITIAL_ADMIN_EMAIL.
 * Usage: npm run admin:claim
 */
export async function assignInitialAdminClaim(targetEmail = env.initialAdminEmail) {
  const normalizedTarget = String(targetEmail || '').trim().toLowerCase();
  if (!normalizedTarget || normalizedTarget !== env.initialAdminEmail) {
    throw new Error(
      `Refusing admin claim assignment: email "${normalizedTarget}" does not match INITIAL_ADMIN_EMAIL (${env.initialAdminEmail}).`
    );
  }

  if (!isFirebaseAdminReady()) {
    throw new Error('Firebase Admin SDK credentials are missing in backend/.env.');
  }

  const auth = getAdminAuth();
  const db = getFirestoreDb();

  const userRecord = await auth.getUserByEmail(normalizedTarget);
  await auth.setCustomUserClaims(userRecord.uid, {
    role: 'admin',
    admin: true,
  });

  // Revoke prior refresh tokens so the new claim takes effect on next sign-in/refresh
  await auth.revokeRefreshTokens(userRecord.uid);

  await db
    .collection('users')
    .doc(userRecord.uid)
    .set(
      {
        uid: userRecord.uid,
        email: normalizedTarget,
        name: userRecord.displayName || 'Master Tailor (Owner)',
        role: 'admin',
        active: true,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

  return { uid: userRecord.uid, email: normalizedTarget, role: 'admin' };
}

// Run when invoked directly via CLI
if (process.argv[1] && process.argv[1].endsWith('setAdminClaim.js')) {
  const cliEmail = process.argv[2] || env.initialAdminEmail;
  assignInitialAdminClaim(cliEmail)
    .then((result) => {
      console.log('Admin custom claim assigned successfully:', result);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Failed to assign admin claim:', err.message);
      process.exit(1);
    });
}
