import { admin, getFirestoreDb } from '../config/firebaseAdmin.js';
import { ApiError } from '../utils/apiResponse.js';

export async function listCustomerAddresses(uid, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('addresses').where('userId', '==', uid).get();
  return snap.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }))
    .sort((a, b) => Number(Boolean(b.isDefaultDelivery)) - Number(Boolean(a.isDefaultDelivery)));
}

export async function createCustomerAddress(uid, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const existingSnap = await db.collection('addresses').where('userId', '==', uid).get();

  const makeDefaultDelivery = existingSnap.empty || Boolean(payload.isDefaultDelivery);
  const makeDefaultBilling = existingSnap.empty || Boolean(payload.isDefaultBilling);

  const batch = db.batch();
  if (makeDefaultDelivery || makeDefaultBilling) {
    existingSnap.docs.forEach((doc) => {
      const updates = {};
      if (makeDefaultDelivery && doc.data().isDefaultDelivery) updates.isDefaultDelivery = false;
      if (makeDefaultBilling && doc.data().isDefaultBilling) updates.isDefaultBilling = false;
      if (Object.keys(updates).length > 0) {
        batch.set(doc.ref, { ...updates, updatedAt: now }, { merge: true });
      }
    });
  }

  const ref = db.collection('addresses').doc();
  const record = {
    id: ref.id,
    userId: uid,
    label: payload.label,
    recipient: payload.recipient,
    phone: payload.phone || '',
    line1: payload.line1,
    city: payload.city,
    state: payload.state || '',
    pincode: payload.pincode,
    isDefaultDelivery: makeDefaultDelivery,
    isDefaultBilling: makeDefaultBilling,
    createdAt: now,
    updatedAt: now,
  };
  batch.set(ref, record);
  await batch.commit();
  return record;
}

export async function updateCustomerAddress(uid, addressId, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const targetRef = db.collection('addresses').doc(addressId);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) {
    throw new ApiError(404, 'Address not found.', 'ADDRESS_NOT_FOUND');
  }
  if (targetSnap.data().userId !== uid) {
    throw new ApiError(403, 'You cannot modify another customer address.', 'FORBIDDEN');
  }

  const now = admin.firestore.FieldValue.serverTimestamp();
  const batch = db.batch();

  if (payload.isDefaultDelivery || payload.isDefaultBilling) {
    const allSnap = await db.collection('addresses').where('userId', '==', uid).get();
    allSnap.docs.forEach((doc) => {
      if (doc.id === addressId) return;
      const clear = {};
      if (payload.isDefaultDelivery && doc.data().isDefaultDelivery) clear.isDefaultDelivery = false;
      if (payload.isDefaultBilling && doc.data().isDefaultBilling) clear.isDefaultBilling = false;
      if (Object.keys(clear).length > 0) {
        batch.set(doc.ref, { ...clear, updatedAt: now }, { merge: true });
      }
    });
  }

  batch.set(targetRef, { ...payload, updatedAt: now }, { merge: true });
  await batch.commit();

  const updatedSnap = await targetRef.get();
  return { id: updatedSnap.id, ...updatedSnap.data() };
}

export async function deleteCustomerAddress(uid, addressId, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const targetRef = db.collection('addresses').doc(addressId);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) {
    throw new ApiError(404, 'Address not found.', 'ADDRESS_NOT_FOUND');
  }
  if (targetSnap.data().userId !== uid) {
    throw new ApiError(403, 'You cannot delete another customer address.', 'FORBIDDEN');
  }

  await targetRef.delete();
  return { deletedId: addressId };
}
