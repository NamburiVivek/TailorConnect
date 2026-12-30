import { env } from '../config/env.js';
import { admin, getFirestoreDb } from '../config/firebaseAdmin.js';
import { ApiError } from '../utils/apiResponse.js';
import {
  formatStageLabel,
  sendOrderPlacedEmails,
  sendOrderStatusUpdateEmail,
  sendTransactionalEmail,
} from './emailService.js';

export const PIPELINE_STEPS = [
  'pending',
  'cutting',
  'stitching',
  'finishing',
  'quality_check',
  'completed',
];

const DEFAULT_QC_CHECKLIST = {
  measurements: false,
  stitching: false,
  fabric: false,
  accessories: false,
  finishing: false,
  customerInstructions: false,
};

const BODY_MEASUREMENT_KEYS = [
  'height',
  'weight',
  'chest',
  'waist',
  'hips',
  'shoulder',
  'sleeveLength',
  'neck',
];

function hasRealMeasurements(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return false;
  return BODY_MEASUREMENT_KEYS.some((key) => {
    const raw = String(snapshot[key] ?? '').trim();
    if (!raw) return false;
    return !/^(undefined|null|tbd|none|n\/a)/i.test(raw);
  });
}

function buildSnapshotFromMeasurementDoc(docData = {}) {
  const unit = docData.unit || 'cm';
  const snapshot = {};
  for (const key of BODY_MEASUREMENT_KEYS) {
    const val = String(docData[key] ?? '').trim();
    if (!val) continue;
    const suffix = key === 'weight' ? (unit === 'in' ? 'lbs' : 'kg') : unit;
    snapshot[key] = `${val} ${suffix}`;
  }
  return snapshot;
}

function formatDisplayDate(dateInput) {
  if (!dateInput) {
    return new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return String(dateInput);
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function nowTimeLabel() {
  return new Date().toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function deriveNegotiationFromAdminStatus(adminStatus, currentNegotiation = 'Pending Review') {
  if (adminStatus === 'cancelled') return 'Cancelled';
  if (adminStatus === 'completed') return 'Ready for Delivery';
  if (['cutting', 'stitching', 'finishing', 'quality_check'].includes(adminStatus)) {
    return 'In Production';
  }
  return currentNegotiation;
}

export function sanitizeOrderForCustomer(orderDoc) {
  const { internalNotes: _hidden, ...safe } = orderDoc;
  return safe;
}

export function formatOrderRecord(doc) {
  const data = typeof doc.data === 'function' ? doc.data() : doc;
  const id = doc.id || data.id;
  const effectivePrice = Number(data.agreedTotal ?? data.price ?? data.amount ?? 0);
  const paidAmount = Number(data.paidAmount ?? data.paid ?? 0);
  return {
    ...data,
    id,
    orderNumber: data.orderNumber || id,
    garmentName: data.garmentName || data.garment || '',
    garment: data.garment || data.garmentName || '',
    price: effectivePrice,
    amount: effectivePrice,
    paidAmount,
    paid: paidAmount,
    balanceDue: Math.max(0, effectivePrice - paidAmount),
    negotiationStatus: data.negotiationStatus || 'Pending Review',
    orderConfirmed: Boolean(
      data.orderConfirmed ||
        paidAmount > 0 ||
        ['Payment Completed', 'In Production', 'Ready for Delivery', 'Delivered'].includes(
          data.negotiationStatus
        )
    ),
    adminStatus: data.adminStatus || data.status || 'pending',
    status: data.status || data.adminStatus || 'pending',
    date: data.date || data.orderDate || formatDisplayDate(),
    orderDate: data.orderDate || data.date || formatDisplayDate(),
    displayDue: data.displayDue || data.dueDate || 'Within 14 Days',
    dueDate: data.dueDate || data.displayDue || 'Within 14 Days',
    measurements: data.measurements || data.measurementsSnapshot || {},
    measurementsSnapshot: data.measurementsSnapshot || data.measurements || {},
    timeline: Array.isArray(data.timeline) ? data.timeline : [],
    messages: Array.isArray(data.messages) ? data.messages : [],
    referenceImages: Array.isArray(data.referenceImages) ? data.referenceImages : [],
    qcChecklist: data.qcChecklist || DEFAULT_QC_CHECKLIST,
  };
}

export async function createCustomerOrderRecord(
  authContext,
  payload,
  dbOverride = null,
  { emailSender = sendTransactionalEmail, adminEmailOverride = null } = {}
) {
  const db = dbOverride || getFirestoreDb();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const userSnap = await db.collection('users').doc(authContext.uid).get();
  const userProfile = userSnap.exists ? userSnap.data() : {};

  let resolvedMeasurements = hasRealMeasurements(payload.measurementsSnapshot)
    ? payload.measurementsSnapshot
    : null;
  let resolvedMeasurementDate = payload.measurementDate || '';

  if (!resolvedMeasurements) {
    const measSnap = await db
      .collection('measurements')
      .where('userId', '==', authContext.uid)
      .get();
    if (!measSnap.empty) {
      const sorted = measSnap.docs
        .map((d) => d.data())
        .sort((a, b) => Number(Boolean(b.isCurrent)) - Number(Boolean(a.isCurrent)));
      const currentMeas = sorted.find((m) => hasRealMeasurements(m)) || sorted[0];
      const built = buildSnapshotFromMeasurementDoc(currentMeas);
      if (hasRealMeasurements(built)) {
        resolvedMeasurements = built;
        resolvedMeasurementDate = currentMeas.date || resolvedMeasurementDate || 'Saved Profile';
      }
    }
  }

  if (!resolvedMeasurements) {
    throw new ApiError(
      400,
      'Body measurements are required before placing a custom order. Please add your measurements first.',
      'MEASUREMENTS_REQUIRED'
    );
  }

  const orderNum = `TS${Math.floor(2030 + Math.random() * 7900)}`;
  const ref = db.collection('orders').doc(orderNum);
  const displayDate = formatDisplayDate();
  const estimated = Number(payload.estimatedPrice) || 0;

  const doc = {
    id: ref.id,
    orderNumber: ref.id,
    userId: authContext.uid,
    customerId: authContext.uid,
    customerName: userProfile.name || authContext.email?.split('@')[0] || 'Customer',
    customerEmail: authContext.email || userProfile.email || '',
    customerPhone: userProfile.phone || '',
    isWalkIn: false,
    garmentName: payload.garmentName,
    garment: payload.garmentName,
    category: payload.category,
    designId: payload.designId || '',
    designTitle: payload.designTitle || payload.garmentName,
    fabricId: payload.fabricId || '',
    fabric: payload.fabric || '',
    fit: payload.fit || 'Regular Fit',
    occasion: payload.occasion || 'Formal',
    customizations: payload.customizations || {},
    referenceImages: payload.referenceImages || [],
    measurementDate: resolvedMeasurementDate || 'Saved Profile',
    measurementsSnapshot: resolvedMeasurements,
    measurements: resolvedMeasurements,
    estimatedPrice: estimated,
    agreedTotal: null,
    price: estimated,
    amount: estimated,
    paidAmount: 0,
    paid: 0,
    balanceDue: estimated,
    paymentStatus: 'Unpaid',
    negotiationStatus: 'Pending Review',
    orderConfirmed: false,
    adminStatus: 'pending',
    status: 'pending',
    priority: 'Normal',
    date: displayDate,
    orderDate: displayDate,
    dueDate: payload.deliveryDate || 'Within 14 Days',
    displayDue: payload.deliveryDate || 'Within 14 Days',
    swatch: 'from-[#071D2E] via-[#10324B] to-[#00131E]',
    internalNotes: '',
    qcChecklist: { ...DEFAULT_QC_CHECKLIST },
    timeline: [
      {
        stage: 'Order Submitted (Pending Tailor Confirmation)',
        time: nowTimeLabel(),
        note: 'Submitted for tailor review and order confirmation before payment opens.',
      },
    ],
    messages: payload.notes
      ? [{ sender: 'Customer', text: payload.notes, time: nowTimeLabel() }]
      : [],
    createdAt: now,
    updatedAt: now,
  };

  await ref.set(doc);
  const formatted = sanitizeOrderForCustomer(formatOrderRecord(doc));
  await sendOrderPlacedEmails(
    { order: formatted, adminEmail: adminEmailOverride || env.initialAdminEmail },
    emailSender
  );
  return formatted;
}

export async function createWalkInOrderRecord(payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const orderNum = `TS${Math.floor(2030 + Math.random() * 7900)}`;
  const ref = db.collection('orders').doc(orderNum);
  const displayDate = formatDisplayDate();
  const amount = Number(payload.amount) || 0;

  const doc = {
    id: ref.id,
    orderNumber: ref.id,
    userId: payload.customerId || 'WALK-IN',
    customerId: payload.customerId || 'WALK-IN',
    customerName: payload.customerName,
    customerEmail: payload.customerEmail || '',
    customerPhone: payload.customerPhone || '',
    isWalkIn: payload.isWalkIn !== false,
    garmentName: payload.garment,
    garment: payload.garment,
    category: payload.category,
    designTitle: payload.garment,
    fabric: payload.fabric || 'Super 120s Wool',
    fit: 'Custom',
    occasion: 'Studio Order',
    referenceImages: [],
    measurementDate: displayDate,
    measurementsSnapshot: payload.measurements || {},
    measurements: payload.measurements || {},
    estimatedPrice: amount,
    agreedTotal: amount,
    price: amount,
    amount,
    paidAmount: 0,
    paid: 0,
    balanceDue: amount,
    paymentStatus: 'Unpaid',
    negotiationStatus: 'Awaiting Payment',
    adminStatus: 'pending',
    status: 'pending',
    priority: payload.priority || 'Normal',
    date: displayDate,
    orderDate: displayDate,
    dueDate: payload.dueDate || 'Within 14 Days',
    displayDue: formatDisplayDate(payload.dueDate),
    swatch: 'from-[#071D2E] via-[#10324B] to-[#00131E]',
    internalNotes: payload.internalNotes || '',
    qcChecklist: { ...DEFAULT_QC_CHECKLIST },
    timeline: [
      {
        stage: 'Studio Order Created',
        time: nowTimeLabel(),
        note: 'Created directly in SHAPE studio.',
      },
    ],
    messages: [],
    createdAt: now,
    updatedAt: now,
  };

  await ref.set(doc);
  return formatOrderRecord(doc);
}

export async function listOrdersForCaller(authContext, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  if (authContext.role === 'admin') {
    const snap = await db.collection('orders').get();
    return snap.docs.map(formatOrderRecord);
  }
  const snap = await db.collection('orders').where('userId', '==', authContext.uid).get();
  return snap.docs.map((doc) => sanitizeOrderForCustomer(formatOrderRecord(doc)));
}

export async function getOrderByIdForCaller(authContext, orderId, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('orders').doc(orderId).get();
  if (!snap.exists) {
    throw new ApiError(404, 'Order not found.', 'ORDER_NOT_FOUND');
  }
  const record = formatOrderRecord(snap);
  if (authContext.role !== 'admin' && record.userId !== authContext.uid) {
    throw new ApiError(403, 'You do not have permission to view this order.', 'FORBIDDEN');
  }
  return authContext.role === 'admin' ? record : sanitizeOrderForCustomer(record);
}

export async function addOrderMessageOrAlteration(authContext, orderId, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('orders').doc(orderId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new ApiError(404, 'Order not found.', 'ORDER_NOT_FOUND');
  }
  const current = formatOrderRecord(snap);
  if (authContext.role !== 'admin' && current.userId !== authContext.uid) {
    throw new ApiError(403, 'You cannot message on another customer order.', 'FORBIDDEN');
  }

  const senderLabel = authContext.role === 'admin' ? 'Master Tailor' : 'Customer';
  const nextMessages = [
    ...current.messages,
    { sender: senderLabel, text: payload.text, time: nowTimeLabel() },
  ];
  const nextTimeline = payload.isAlteration
    ? [
        ...current.timeline,
        { stage: 'Alteration Requested', time: nowTimeLabel(), note: payload.text },
      ]
    : current.timeline;

  await ref.set(
    {
      messages: nextMessages,
      timeline: nextTimeline,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  const updated = formatOrderRecord(await ref.get());
  return authContext.role === 'admin' ? updated : sanitizeOrderForCustomer(updated);
}

export async function updateAdminOrderRecord(
  orderId,
  payload,
  dbOverride = null,
  { emailSender = sendTransactionalEmail } = {}
) {
  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('orders').doc(orderId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new ApiError(404, 'Order not found.', 'ORDER_NOT_FOUND');
  }
  const current = formatOrderRecord(snap);
  const nextStatus = payload.status || current.adminStatus;
  const nextPrice =
    payload.agreedTotal !== undefined ? Number(payload.agreedTotal) : current.price;
  const nextBalance = Math.max(0, nextPrice - current.paidAmount);

  const nextNegotiation = payload.confirmOrder
    ? nextBalance <= 0 && current.paidAmount > 0
      ? 'Payment Completed'
      : 'Awaiting Payment'
    : payload.negotiationStatus ||
      (payload.status
        ? deriveNegotiationFromAdminStatus(payload.status, current.negotiationStatus)
        : current.negotiationStatus);

  const nextTimeline = [...current.timeline];
  if (payload.confirmOrder) {
    nextTimeline.push({
      stage: 'Order Confirmed by Studio — Awaiting Payment',
      time: nowTimeLabel(),
      note:
        payload.note ||
        `Final agreed price ₹${nextPrice.toLocaleString('en-IN')} confirmed. Customer can now complete payment to confirm the order.`,
    });
  } else if (payload.status && payload.status !== current.adminStatus) {
    nextTimeline.push({
      stage: `Stage Updated: ${payload.status.replace('_', ' ')}`,
      time: nowTimeLabel(),
      note: payload.note || `Production stage updated to ${payload.status}.`,
    });
  } else if (payload.agreedTotal !== undefined && payload.agreedTotal !== current.agreedTotal) {
    nextTimeline.push({
      stage: 'Agreed Price Updated',
      time: nowTimeLabel(),
      note: payload.note || `Final agreed price updated to ₹${nextPrice.toLocaleString('en-IN')}.`,
    });
  }

  const shouldSetAgreedPrice = payload.agreedTotal !== undefined || Boolean(payload.confirmOrder);

  const updates = {
    ...(payload.status !== undefined
      ? { status: nextStatus, adminStatus: nextStatus }
      : {}),
    negotiationStatus: nextNegotiation,
    ...(payload.priority !== undefined ? { priority: payload.priority } : {}),
    ...(payload.dueDate !== undefined
      ? { dueDate: payload.dueDate, displayDue: formatDisplayDate(payload.dueDate) }
      : {}),
    ...(shouldSetAgreedPrice
      ? {
          agreedTotal: nextPrice,
          price: nextPrice,
          amount: nextPrice,
          balanceDue: nextBalance,
        }
      : {}),
    ...(payload.internalNotes !== undefined ? { internalNotes: payload.internalNotes } : {}),
    ...(payload.qcChecklist !== undefined ? { qcChecklist: payload.qcChecklist } : {}),
    timeline: nextTimeline,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  await ref.set(updates, { merge: true });
  const updated = formatOrderRecord(await ref.get());

  const statusChanged = Boolean(payload.status && payload.status !== current.adminStatus);
  const negotiationChanged = Boolean(
    payload.negotiationStatus && payload.negotiationStatus !== current.negotiationStatus
  );

  if (payload.confirmOrder || statusChanged || negotiationChanged) {
    const statusTitle = payload.confirmOrder
      ? 'Confirmed by Studio — Awaiting Payment'
      : statusChanged
        ? formatStageLabel(updated.adminStatus)
        : updated.negotiationStatus;

    const note = payload.confirmOrder
      ? `Your order and final price ₹${updated.price.toLocaleString('en-IN')} are confirmed. Please complete your payment in the Customer Portal to begin tailoring.`
      : payload.note || `Your order status is now "${statusTitle}".`;

    await sendOrderStatusUpdateEmail({ order: updated, statusTitle, note }, emailSender);
  }

  return updated;
}

export async function bulkAdvanceAdminOrders(
  orderIds,
  dbOverride = null,
  { emailSender = sendTransactionalEmail } = {}
) {
  const db = dbOverride || getFirestoreDb();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const batch = db.batch();
  const advanced = [];
  const notifications = [];

  for (const orderId of orderIds) {
    const ref = db.collection('orders').doc(orderId);
    const snap = await ref.get();
    if (!snap.exists) continue;
    const current = formatOrderRecord(snap);
    const idx = PIPELINE_STEPS.indexOf(current.adminStatus);
    if (idx === -1 || idx >= PIPELINE_STEPS.length - 1) continue;
    const nextStage = PIPELINE_STEPS[idx + 1];
    const nextNegotiation = deriveNegotiationFromAdminStatus(
      nextStage,
      current.negotiationStatus
    );
    const nextTimeline = [
      ...current.timeline,
      {
        stage: `Stage Updated: ${nextStage.replace('_', ' ')}`,
        time: nowTimeLabel(),
        note: 'Bulk advanced in workshop queue.',
      },
    ];
    batch.set(
      ref,
      {
        status: nextStage,
        adminStatus: nextStage,
        negotiationStatus: nextNegotiation,
        timeline: nextTimeline,
        updatedAt: now,
      },
      { merge: true }
    );
    advanced.push(orderId);
    notifications.push({
      order: { ...current, adminStatus: nextStage, status: nextStage, negotiationStatus: nextNegotiation },
      statusTitle: formatStageLabel(nextStage),
      note: `Your order has moved to ${formatStageLabel(nextStage)}.`,
    });
  }

  await batch.commit();
  await Promise.all(
    notifications.map((item) => sendOrderStatusUpdateEmail(item, emailSender))
  );
  return { advancedIds: advanced };
}
