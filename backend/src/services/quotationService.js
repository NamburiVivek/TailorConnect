import { admin, getFirestoreDb } from '../config/firebaseAdmin.js';
import { ApiError } from '../utils/apiResponse.js';
import { formatOrderRecord } from './orderService.js';

/**
 * Server-authoritative quotation pricing calculation.
 * Never relies on client-supplied subtotals or totals.
 */
export function computeQuotationTotals({
  items = [],
  discount = 0,
  taxRate = 5,
  advancePercent = 50,
}) {
  const subtotal = items.reduce(
    (sum, item) => sum + (Number(item.qty) || 0) * (Number(item.unitPrice) || 0),
    0
  );
  const safeDiscount = Math.min(subtotal, Math.max(0, Number(discount) || 0));
  const taxable = Math.max(0, subtotal - safeDiscount);
  const safeTaxRate = Math.max(0, Number(taxRate) || 0);
  const taxAmount = Math.round((taxable * safeTaxRate) / 100);
  const finalTotal = taxable + taxAmount;
  const safeAdvancePct = Math.min(100, Math.max(0, Number(advancePercent) || 50));
  const advanceAmount = Math.round((finalTotal * safeAdvancePct) / 100);

  return {
    subtotal,
    discount: safeDiscount,
    taxRate: safeTaxRate,
    taxAmount,
    finalTotal,
    advancePercent: safeAdvancePct,
    advanceAmount,
  };
}

export async function createQuotationRequestRecord(authContext, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const userSnap = await db.collection('users').doc(authContext.uid).get();
  const userProfile = userSnap.exists ? userSnap.data() : {};

  const quoteId = `QT-${Math.floor(510 + Math.random() * 9400)}`;
  const ref = db.collection('quotations').doc(quoteId);

  const items = [
    {
      label: 'Base Tailoring & Pattern',
      qty: 1,
      unitPrice: Number(payload.basePrice) || 4000,
    },
    {
      label: `${payload.fabric || 'Selected Fabric'} (Est. 2.5m)`,
      qty: 2.5,
      unitPrice: Number(payload.fabricRate) || 1400,
    },
  ];
  const totals = computeQuotationTotals({ items, discount: 0, taxRate: 5, advancePercent: 50 });

  const record = {
    id: ref.id,
    quotationNumber: ref.id,
    orderId: payload.orderId || '',
    userId: authContext.uid,
    customerName: userProfile.name || authContext.email?.split('@')[0] || 'Customer',
    customerEmail: authContext.email || userProfile.email || '',
    garment: payload.garment,
    category: payload.category || '',
    fabric: payload.fabric || '',
    deliveryDate: payload.deliveryDate || 'Within 14 Days',
    notes: payload.notes || '',
    referenceImages: payload.referenceImages || [],
    status: 'Requests',
    items,
    ...totals,
    version: 1,
    history: [
      {
        version: 1,
        status: 'Requests',
        finalTotal: totals.finalTotal,
        updatedBy: 'customer',
        timestamp: new Date().toISOString(),
        note: 'Initial quotation request submitted.',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  await ref.set(record);

  if (payload.orderId) {
    const orderRef = db.collection('orders').doc(payload.orderId);
    const orderSnap = await orderRef.get();
    if (orderSnap.exists && orderSnap.data().userId === authContext.uid) {
      await orderRef.set(
        {
          activeQuotationId: ref.id,
          negotiationStatus: 'Pending Review',
          updatedAt: now,
        },
        { merge: true }
      );
    }
  }

  return record;
}

export async function listQuotationsForCaller(authContext, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap =
    authContext.role === 'admin'
      ? await db.collection('quotations').get()
      : await db.collection('quotations').where('userId', '==', authContext.uid).get();

  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

export async function updateQuotationByAdmin(quotationId, payload, adminAuth, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('quotations').doc(quotationId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new ApiError(404, 'Quotation not found.', 'QUOTATION_NOT_FOUND');
  }

  const current = snap.data();
  const nextItems = payload.items || current.items || [];
  const nextDiscount = payload.discount !== undefined ? payload.discount : current.discount || 0;
  const nextTaxRate = payload.taxRate !== undefined ? payload.taxRate : current.taxRate || 5;
  const nextAdvancePct =
    payload.advancePercent !== undefined ? payload.advancePercent : current.advancePercent || 50;
  const nextStatus = payload.status || current.status;

  const totals = computeQuotationTotals({
    items: nextItems,
    discount: nextDiscount,
    taxRate: nextTaxRate,
    advancePercent: nextAdvancePct,
  });

  const nextVersion = (current.version || 1) + 1;
  const historyEntry = {
    version: nextVersion,
    status: nextStatus,
    finalTotal: totals.finalTotal,
    updatedBy: adminAuth.email || 'admin',
    timestamp: new Date().toISOString(),
    note: payload.notes || `Updated quotation (${nextStatus}).`,
  };

  const now = admin.firestore.FieldValue.serverTimestamp();
  const batch = db.batch();

  const updatedQuote = {
    ...current,
    items: nextItems,
    ...totals,
    status: nextStatus,
    ...(payload.notes !== undefined ? { notes: payload.notes } : {}),
    ...(payload.validUntil !== undefined ? { validUntil: payload.validUntil } : {}),
    version: nextVersion,
    history: [...(current.history || []), historyEntry],
    updatedAt: now,
  };

  batch.set(ref, updatedQuote, { merge: true });

  // Sync agreed final price and negotiation status to linked order if one exists
  if (current.orderId) {
    const orderRef = db.collection('orders').doc(current.orderId);
    const orderSnap = await orderRef.get();
    if (orderSnap.exists) {
      const orderData = formatOrderRecord(orderSnap);
      const nextNegotiation =
        nextStatus === 'Sent'
          ? 'Awaiting Customer Approval'
          : nextStatus === 'Accepted'
            ? 'Awaiting Payment'
            : nextStatus === 'Rejected'
              ? 'Under Discussion'
              : orderData.negotiationStatus;

      const nextTimeline = [...orderData.timeline];
      if (nextStatus === 'Sent' || nextStatus === 'Accepted') {
        nextTimeline.push({
          stage:
            nextStatus === 'Sent'
              ? 'Quotation Sent for Approval'
              : 'Quotation Accepted',
          time: new Date().toLocaleString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
          note: `Agreed total: ₹${totals.finalTotal.toLocaleString('en-IN')}.`,
        });
      }

      batch.set(
        orderRef,
        {
          activeQuotationId: quotationId,
          agreedTotal: totals.finalTotal,
          price: totals.finalTotal,
          amount: totals.finalTotal,
          balanceDue: Math.max(0, totals.finalTotal - orderData.paidAmount),
          negotiationStatus: nextNegotiation,
          timeline: nextTimeline,
          updatedAt: now,
        },
        { merge: true }
      );
    }
  }

  await batch.commit();
  return updatedQuote;
}

export async function respondToQuotationByCustomer(authContext, quotationId, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('quotations').doc(quotationId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new ApiError(404, 'Quotation not found.', 'QUOTATION_NOT_FOUND');
  }

  const current = snap.data();
  if (current.userId !== authContext.uid) {
    throw new ApiError(403, 'You cannot respond to another customer quotation.', 'FORBIDDEN');
  }

  if (!['Sent', 'Requests'].includes(current.status)) {
    throw new ApiError(
      400,
      `Quotation in status "${current.status}" cannot be ${payload.decision.toLowerCase()}.`,
      'INVALID_QUOTATION_TRANSITION'
    );
  }

  const now = admin.firestore.FieldValue.serverTimestamp();
  const nextVersion = (current.version || 1) + 1;
  const historyEntry = {
    version: nextVersion,
    status: payload.decision,
    finalTotal: current.finalTotal,
    updatedBy: 'customer',
    timestamp: new Date().toISOString(),
    note: payload.note || `Customer ${payload.decision.toLowerCase()} the quotation.`,
  };

  const batch = db.batch();
  batch.set(
    ref,
    {
      status: payload.decision,
      version: nextVersion,
      history: [...(current.history || []), historyEntry],
      ...(payload.decision === 'Accepted'
        ? { acceptedAt: now }
        : { rejectedAt: now }),
      updatedAt: now,
    },
    { merge: true }
  );

  if (current.orderId) {
    const orderRef = db.collection('orders').doc(current.orderId);
    const orderSnap = await orderRef.get();
    if (orderSnap.exists) {
      const orderData = formatOrderRecord(orderSnap);
      const nextNegotiation =
        payload.decision === 'Accepted' ? 'Awaiting Payment' : 'Under Discussion';
      const nextTimeline = [
        ...orderData.timeline,
        {
          stage:
            payload.decision === 'Accepted'
              ? 'Customer Accepted Quotation'
              : 'Customer Requested Price Revision',
          time: new Date().toLocaleString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
          note:
            payload.note ||
            (payload.decision === 'Accepted'
              ? `Approved final price ₹${Number(current.finalTotal).toLocaleString('en-IN')}. Ready for Razorpay payment.`
              : 'Customer requested further discussion on quotation.'),
        },
      ];
      batch.set(
        orderRef,
        {
          agreedTotal: current.finalTotal,
          price: current.finalTotal,
          amount: current.finalTotal,
          balanceDue: Math.max(0, Number(current.finalTotal) - orderData.paidAmount),
          negotiationStatus: nextNegotiation,
          timeline: nextTimeline,
          updatedAt: now,
        },
        { merge: true }
      );
    }
  }

  await batch.commit();
  return { id: quotationId, ...current, status: payload.decision };
}
