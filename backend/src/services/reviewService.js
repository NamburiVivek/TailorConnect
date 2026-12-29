import { admin, getFirestoreDb } from '../config/firebaseAdmin.js';
import { ApiError } from '../utils/apiResponse.js';

export async function listPublicReviews(dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('reviews').where('status', '==', 'Published').get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function listAdminReviews(dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('reviews').get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Only customers with a completed order they own may submit a review for that order.
 */
export async function submitCustomerReview(authContext, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const orderSnap = await db.collection('orders').doc(payload.orderId).get();
  if (!orderSnap.exists) {
    throw new ApiError(404, 'Order not found.', 'ORDER_NOT_FOUND');
  }

  const order = orderSnap.data();
  if (order.userId !== authContext.uid) {
    throw new ApiError(403, 'You can only review your own completed orders.', 'FORBIDDEN');
  }
  if ((order.adminStatus || order.status) !== 'completed') {
    throw new ApiError(
      400,
      'Reviews can only be submitted once the order is completed.',
      'ORDER_NOT_COMPLETED'
    );
  }

  const existing = await db.collection('reviews').where('orderId', '==', payload.orderId).get();
  if (!existing.empty) {
    throw new ApiError(409, 'You have already submitted a review for this order.', 'DUPLICATE_REVIEW');
  }

  const revId = `REV-${Date.now()}`;
  const now = admin.firestore.FieldValue.serverTimestamp();
  const record = {
    id: revId,
    orderId: payload.orderId,
    userId: authContext.uid,
    customerName: order.customerName || authContext.email?.split('@')[0] || 'Client',
    product: order.garmentName || order.garment || 'Bespoke Garment',
    productCategory: order.category || 'Bespoke',
    rating: payload.rating,
    comment: payload.comment,
    imageUrls: payload.imageUrls || [],
    status: 'Pending',
    featured: false,
    reply: '',
    date: new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    createdAt: now,
    updatedAt: now,
  };

  await db.collection('reviews').doc(revId).set(record);
  return record;
}

export async function moderateReviewRecord(reviewId, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('reviews').doc(reviewId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new ApiError(404, 'Review not found.', 'REVIEW_NOT_FOUND');
  }

  const next = {
    ...snap.data(),
    ...payload,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };
  await ref.set(next, { merge: true });
  return { id: reviewId, ...next };
}

export async function deleteReviewRecord(reviewId, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('reviews').doc(reviewId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new ApiError(404, 'Review not found.', 'REVIEW_NOT_FOUND');
  }
  await ref.delete();
  return { deletedId: reviewId };
}
