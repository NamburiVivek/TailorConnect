import { admin, getFirestoreDb } from '../config/firebaseAdmin.js';
import { ApiError } from '../utils/apiResponse.js';
import { sendAccountCreatedEmail, sendTransactionalEmail } from './emailService.js';
import { consumeRegistrationOtpToken } from './otpService.js';

export const DEFAULT_NOTIFICATION_PREFS = {
  orderUpdates: true,
  appointmentReminders: true,
  paymentConfirmations: true,
  offersAndLaunches: false,
  tailoringTips: true,
  channels: {
    email: true,
    browserPush: true,
    mobilePush: false,
  },
  dndEnabled: false,
  dndStart: '22:00',
  dndEnd: '08:00',
};

function sanitizeUserDoc(data = {}) {
  const { internalNotes: _hidden, ...safe } = data;
  return safe;
}

/**
 * Persists a newly registered customer's Firestore profile and optional initial measurement
 * inside an atomic Firestore batch. Role is strictly fixed to 'customer' (unless caller
 * already holds verified 'admin' claim).
 */
export async function onboardCustomerAccount(
  authContext,
  payload,
  dbOverride = null,
  { emailSender = sendTransactionalEmail } = {}
) {
  const db = dbOverride || getFirestoreDb();
  const { uid, email, role } = authContext;
  const now = admin.firestore.FieldValue.serverTimestamp();

  const userRef = db.collection('users').doc(uid);
  const existingSnap = await userRef.get();

  const authoritativeRole = role === 'admin' ? 'admin' : 'customer';

  let emailOtpVerified = existingSnap.exists ? Boolean(existingSnap.data()?.emailOtpVerified) : false;
  if (payload.otpVerificationToken && email) {
    emailOtpVerified = await consumeRegistrationOtpToken(
      { email, verificationToken: payload.otpVerificationToken },
      db
    );
  }

  const hasMeasurements = Boolean(
    payload.measurements &&
      ['height', 'weight', 'chest', 'waist', 'hips', 'shoulder', 'sleeveLength', 'neck'].some(
        (k) => String(payload.measurements[k] || '').trim().length > 0
      )
  );

  const batch = db.batch();

  const userDoc = {
    uid,
    email: email || '',
    name: payload.name,
    phone: payload.phone || (existingSnap.exists ? existingSnap.data()?.phone || '' : ''),
    emailOtpVerified,
    role: authoritativeRole,
    stylePreferences: payload.stylePreferences || {
      styles: ['Formal'],
      garments: ['Shirts', 'Suits'],
      fit: 'Regular Fit',
      fabrics: ['Cotton'],
      colours: ['Midnight Navy'],
    },
    favouriteDesignIds: existingSnap.exists ? existingSnap.data()?.favouriteDesignIds || [] : [],
    notificationPrefs: existingSnap.exists
      ? existingSnap.data()?.notificationPrefs || DEFAULT_NOTIFICATION_PREFS
      : DEFAULT_NOTIFICATION_PREFS,
    segment: existingSnap.exists ? existingSnap.data()?.segment || 'New' : 'New',
    active: true,
    updatedAt: now,
    ...(existingSnap.exists ? {} : { createdAt: now }),
  };

  batch.set(userRef, userDoc, { merge: true });

  let createdMeasurement = null;
  if (hasMeasurements) {
    const measRef = db.collection('measurements').doc();
    createdMeasurement = {
      id: measRef.id,
      userId: uid,
      unit: payload.measurements.unit || 'cm',
      height: payload.measurements.height || '',
      weight: payload.measurements.weight || '',
      chest: payload.measurements.chest || '',
      waist: payload.measurements.waist || '',
      hips: payload.measurements.hips || '',
      shoulder: payload.measurements.shoulder || '',
      sleeveLength: payload.measurements.sleeveLength || '',
      neck: payload.measurements.neck || '',
      notes: payload.measurements.notes || 'Initial onboarding profile.',
      isCurrent: true,
      recordedBy: 'customer',
      createdAt: now,
      updatedAt: now,
    };
    batch.set(measRef, createdMeasurement);
  }

  await batch.commit();

  if (!existingSnap.exists && email) {
    await sendAccountCreatedEmail({ to: email, name: payload.name }, emailSender);
  }

  return {
    profile: {
      ...userDoc,
      measurements: createdMeasurement || null,
    },
  };
}

export async function getCustomerProfile(uid, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const userSnap = await db.collection('users').doc(uid).get();
  if (!userSnap.exists) {
    throw new ApiError(404, 'Customer profile not found.', 'PROFILE_NOT_FOUND');
  }
  return sanitizeUserDoc(userSnap.data());
}

export async function updateCustomerProfileData(uid, updates, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const userRef = db.collection('users').doc(uid);
  const existingSnap = await userRef.get();
  const existing = existingSnap.exists ? existingSnap.data() : {};

  const safeUpdates = {
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  if (updates.name !== undefined) safeUpdates.name = updates.name;
  if (updates.phone !== undefined) safeUpdates.phone = updates.phone;
  if (updates.dob !== undefined) safeUpdates.dob = updates.dob;
  if (updates.avatarUrl !== undefined) safeUpdates.avatarUrl = updates.avatarUrl;
  if (updates.avatarPublicId !== undefined) safeUpdates.avatarPublicId = updates.avatarPublicId;
  if (updates.favouriteDesignIds !== undefined) {
    safeUpdates.favouriteDesignIds = updates.favouriteDesignIds;
  }
  if (updates.stylePreferences !== undefined) {
    safeUpdates.stylePreferences = {
      ...(existing.stylePreferences || {}),
      ...updates.stylePreferences,
    };
  }
  if (updates.notificationPrefs !== undefined) {
    safeUpdates.notificationPrefs = {
      ...(existing.notificationPrefs || DEFAULT_NOTIFICATION_PREFS),
      ...updates.notificationPrefs,
      channels: {
        ...(existing.notificationPrefs?.channels || DEFAULT_NOTIFICATION_PREFS.channels),
        ...(updates.notificationPrefs.channels || {}),
      },
    };
  }

  await userRef.set(safeUpdates, { merge: true });
  const refreshed = await userRef.get();
  return sanitizeUserDoc(refreshed.data());
}

export async function toggleCustomerFavourite(uid, designId, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const userRef = db.collection('users').doc(uid);

  const nextIds = await db.runTransaction(async (tx) => {
    const snap = await tx.get(userRef);
    const current = snap.exists ? snap.data()?.favouriteDesignIds || [] : [];
    const exists = current.includes(designId);
    const updated = exists
      ? current.filter((id) => id !== designId)
      : [designId, ...current];

    tx.set(
      userRef,
      {
        favouriteDesignIds: updated,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    return updated;
  });

  return { favouriteDesignIds: nextIds };
}

export async function exportCustomerData(uid, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const [userSnap, measSnap, addrSnap, ordersSnap, paymentsSnap] = await Promise.all([
    db.collection('users').doc(uid).get(),
    db.collection('measurements').where('userId', '==', uid).get(),
    db.collection('addresses').where('userId', '==', uid).get(),
    db.collection('orders').where('userId', '==', uid).get(),
    db.collection('payments').where('userId', '==', uid).get(),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    profile: userSnap.exists ? sanitizeUserDoc(userSnap.data()) : null,
    measurements: measSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    addresses: addrSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    orders: ordersSnap.docs.map((d) => {
      const { internalNotes: _hidden, ...safeOrder } = d.data();
      return { id: d.id, ...safeOrder };
    }),
    payments: paymentsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
  };
}

export async function requestCustomerDeletion(uid, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const userRef = db.collection('users').doc(uid);
  await userRef.set(
    {
      deletionRequested: true,
      deletionRequestedAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
  return { deletionRequested: true };
}
