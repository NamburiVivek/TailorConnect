import { admin, getFirestoreDb } from '../config/firebaseAdmin.js';
import { ApiError } from '../utils/apiResponse.js';

function formatDisplayDate(ts) {
  const d = ts?.toDate ? ts.toDate() : new Date();
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function serializeMeasurement(doc) {
  const data = doc.data();
  return {
    id: doc.id,
    ...data,
    date: data.date || formatDisplayDate(data.createdAt),
  };
}

export async function listCustomerMeasurements(uid, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('measurements').where('userId', '==', uid).get();
  return snap.docs
    .map(serializeMeasurement)
    .sort((a, b) => Number(Boolean(b.isCurrent)) - Number(Boolean(a.isCurrent)));
}

export async function createCustomerMeasurement(uid, payload, recordedBy = 'customer', dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const existingSnap = await db.collection('measurements').where('userId', '==', uid).get();

  const batch = db.batch();
  existingSnap.docs.forEach((doc) => {
    if (doc.data().isCurrent) {
      batch.set(doc.ref, { isCurrent: false, updatedAt: now }, { merge: true });
    }
  });

  const ref = db.collection('measurements').doc();
  const displayDate = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const entry = {
    id: ref.id,
    userId: uid,
    unit: payload.unit || 'cm',
    height: payload.height || '',
    weight: payload.weight || '',
    chest: payload.chest || '',
    waist: payload.waist || '',
    hips: payload.hips || '',
    shoulder: payload.shoulder || '',
    sleeveLength: payload.sleeveLength || '',
    neck: payload.neck || '',
    notes: payload.notes || '',
    date: displayDate,
    isCurrent: true,
    recordedBy,
    createdAt: now,
    updatedAt: now,
  };
  batch.set(ref, entry);
  await batch.commit();

  return listCustomerMeasurements(uid, db);
}

export async function updateCustomerMeasurement(authContext, measurementId, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('measurements').doc(measurementId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new ApiError(404, 'Measurement profile not found.', 'MEASUREMENT_NOT_FOUND');
  }

  const ownerId = snap.data().userId;
  if (ownerId !== authContext.uid && authContext.role !== 'admin') {
    throw new ApiError(403, 'You cannot edit another customer measurement.', 'FORBIDDEN');
  }

  await ref.set(
    {
      ...payload,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return listCustomerMeasurements(ownerId, db);
}

export async function setCurrentCustomerMeasurement(uid, measurementId, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const targetRef = db.collection('measurements').doc(measurementId);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) {
    throw new ApiError(404, 'Measurement profile not found.', 'MEASUREMENT_NOT_FOUND');
  }
  if (targetSnap.data().userId !== uid) {
    throw new ApiError(403, 'You cannot modify another customer measurement.', 'FORBIDDEN');
  }

  const now = admin.firestore.FieldValue.serverTimestamp();
  const allSnap = await db.collection('measurements').where('userId', '==', uid).get();
  const batch = db.batch();
  allSnap.docs.forEach((doc) => {
    const shouldBeCurrent = doc.id === measurementId;
    if (Boolean(doc.data().isCurrent) !== shouldBeCurrent) {
      batch.set(doc.ref, { isCurrent: shouldBeCurrent, updatedAt: now }, { merge: true });
    }
  });
  await batch.commit();

  return listCustomerMeasurements(uid, db);
}
