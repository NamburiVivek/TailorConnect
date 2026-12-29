import crypto from 'node:crypto';
import PDFDocument from 'pdfkit';
import { env } from '../config/env.js';
import { admin, getFirestoreDb } from '../config/firebaseAdmin.js';
import { getRazorpayClient } from '../config/razorpay.js';
import { ApiError } from '../utils/apiResponse.js';
import { sendOrderStatusUpdateEmail, sendTransactionalEmail } from './emailService.js';
import { formatOrderRecord } from './orderService.js';

function nowDisplayDate() {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function nowDisplayTime() {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function verifyHmacSignature(payloadText, signatureHex, secret) {
  if (!payloadText || !signatureHex || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(payloadText).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(signatureHex), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function validateCouponRecord(code, baseAmount, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) {
    throw new ApiError(400, 'Coupon code is required.', 'COUPON_REQUIRED');
  }

  const snap = await db.collection('coupons').doc(normalized).get();
  if (!snap.exists) {
    throw new ApiError(404, 'Invalid coupon code.', 'COUPON_INVALID');
  }
  const coupon = snap.data();
  if (!coupon.active) {
    throw new ApiError(400, 'This promotional code is inactive.', 'COUPON_INACTIVE');
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    throw new ApiError(400, 'This promotional code has expired.', 'COUPON_EXPIRED');
  }
  if (coupon.minOrderAmount && baseAmount < Number(coupon.minOrderAmount)) {
    throw new ApiError(
      400,
      `Minimum payable amount for ${normalized} is ₹${Number(coupon.minOrderAmount).toLocaleString('en-IN')}.`,
      'COUPON_MIN_NOT_MET'
    );
  }

  let discount = 0;
  if (coupon.discountType === 'percent') {
    discount = Math.round((baseAmount * Number(coupon.value || 0)) / 100);
  } else {
    discount = Number(coupon.value || 0);
  }

  if (coupon.maxDiscount) {
    discount = Math.min(discount, Number(coupon.maxDiscount));
  }
  discount = Math.min(discount, Math.max(0, baseAmount - 1));

  return {
    code: normalized,
    discount,
    message: `Coupon ${normalized} applied: ₹${discount.toLocaleString('en-IN')} off!`,
  };
}

export async function createRazorpayPaymentOrder(
  authContext,
  payload,
  { dbOverride = null, razorpayClientOverride = null, razorpayKeyIdOverride = null } = {}
) {
  const db = dbOverride || getFirestoreDb();
  const orderRef = db.collection('orders').doc(payload.orderId);
  const orderSnap = await orderRef.get();
  if (!orderSnap.exists) {
    throw new ApiError(404, 'Order not found.', 'ORDER_NOT_FOUND');
  }

  const order = formatOrderRecord(orderSnap);
  if (order.userId !== authContext.uid) {
    throw new ApiError(403, 'You can only initiate payment for your own orders.', 'FORBIDDEN');
  }

  // Customers may only pay once the admin has confirmed the order / final price
  if (
    ['Pending Review', 'Under Discussion', 'Awaiting Customer Approval', 'Cancelled'].includes(
      order.negotiationStatus
    )
  ) {
    throw new ApiError(
      400,
      order.negotiationStatus === 'Pending Review'
        ? 'Payment is locked until the tailor reviews and confirms your order.'
        : `Payment is locked while order status is "${order.negotiationStatus}". Accept the agreed quotation first.`,
      'QUOTATION_NOT_APPROVED'
    );
  }

  if (order.activeQuotationId && order.negotiationStatus !== 'Awaiting Payment') {
    const qSnap = await db.collection('quotations').doc(order.activeQuotationId).get();
    if (qSnap.exists && qSnap.data().status !== 'Accepted') {
      throw new ApiError(
        400,
        'Please accept the tailor quotation before initiating payment.',
        'QUOTATION_NOT_ACCEPTED'
      );
    }
  }

  const outstanding = Math.max(0, order.price - order.paidAmount);
  if (outstanding <= 0) {
    throw new ApiError(400, 'This order has no outstanding balance.', 'ALREADY_PAID');
  }

  let basePayable = outstanding;
  if (payload.amountMode === 'advance') {
    basePayable = Math.ceil(outstanding * 0.5);
  } else if (payload.amountMode === 'custom') {
    const custom = Number(payload.customAmount);
    if (!custom || custom < 1 || custom > outstanding) {
      throw new ApiError(
        400,
        `Custom payment must be between ₹1 and ₹${outstanding.toLocaleString('en-IN')}.`,
        'INVALID_PAYMENT_AMOUNT'
      );
    }
    basePayable = Math.round(custom);
  }

  let discountAmount = 0;
  let appliedCoupon = '';
  if (payload.couponCode && payload.couponCode.trim()) {
    const couponInfo = await validateCouponRecord(payload.couponCode, basePayable, db);
    discountAmount = couponInfo.discount;
    appliedCoupon = couponInfo.code;
  }

  const finalPayableInr = Math.max(1, basePayable - discountAmount);
  const amountPaise = Math.round(finalPayableInr * 100);

  const rzClient = razorpayClientOverride || getRazorpayClient();
  const paymentId = `TXN-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;

  const rzOrder = await rzClient.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt: paymentId,
    notes: {
      orderId: order.id,
      userId: authContext.uid,
      paymentRecordId: paymentId,
    },
  });

  const now = admin.firestore.FieldValue.serverTimestamp();
  const paymentRecord = {
    id: paymentId,
    paymentNumber: paymentId,
    invoiceId: `INV-PENDING-${order.id}`,
    invoiceNumber: '',
    orderId: order.id,
    userId: authContext.uid,
    customerName: order.customerName || authContext.email || 'Customer',
    description: `${payload.amountMode === 'full' ? 'Balance Payment' : 'Partial Payment'} — ${order.garmentName}`,
    type: payload.amountMode === 'advance' ? 'Advance' : payload.amountMode === 'full' ? 'Full' : 'Balance',
    method: `${payload.methodCategory} (${payload.methodDetail})`,
    gateway: 'razorpay',
    razorpayOrderId: rzOrder.id,
    razorpayPaymentId: '',
    razorpaySignatureVerified: false,
    amount: finalPayableInr,
    discount: discountAmount,
    discountAmount,
    couponCode: appliedCoupon,
    currency: 'INR',
    status: 'Pending',
    date: nowDisplayDate(),
    time: nowDisplayTime(),
    auditLog: [
      {
        event: 'Order Created at Razorpay',
        status: 'Pending',
        timestamp: new Date().toISOString(),
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  await db.collection('payments').doc(paymentId).set(paymentRecord);

  return {
    paymentRecordId: paymentId,
    razorpayOrderId: rzOrder.id,
    razorpayKeyId: razorpayKeyIdOverride || env.razorpay.keyId,
    amountPaise,
    amountInr: finalPayableInr,
    discountAmount,
    currency: 'INR',
    orderId: order.id,
    garmentName: order.garmentName,
  };
}

export async function verifyAndCaptureRazorpayPayment(
  authContext,
  payload,
  { dbOverride = null, keySecretOverride = null, emailSender = sendTransactionalEmail } = {}
) {
  const db = dbOverride || getFirestoreDb();
  const secret = keySecretOverride || env.razorpay.keySecret;
  if (!secret) {
    throw new ApiError(503, 'Razorpay secret is not configured.', 'RAZORPAY_UNCONFIGURED');
  }

  const signatureValid = verifyHmacSignature(
    `${payload.razorpay_order_id}|${payload.razorpay_payment_id}`,
    payload.razorpay_signature,
    secret
  );

  if (!signatureValid) {
    throw new ApiError(400, 'Invalid Razorpay payment signature.', 'INVALID_PAYMENT_SIGNATURE');
  }

  const paymentRef = db.collection('payments').doc(payload.paymentRecordId);

  const result = await db.runTransaction(async (tx) => {
    const paySnap = await tx.get(paymentRef);
    if (!paySnap.exists) {
      throw new ApiError(404, 'Payment record not found.', 'PAYMENT_NOT_FOUND');
    }

    const payment = { id: paySnap.id, ...paySnap.data() };
    if (payment.userId !== authContext.uid && authContext.role !== 'admin') {
      throw new ApiError(403, 'You cannot verify another customer payment.', 'FORBIDDEN');
    }
    if (payment.razorpayOrderId !== payload.razorpay_order_id) {
      throw new ApiError(400, 'Razorpay order ID mismatch.', 'ORDER_ID_MISMATCH');
    }

    // Duplicate / idempotent replay protection
    if (payment.status === 'Successful') {
      return { payment, alreadyVerified: true };
    }

    // Check if another payment document already captured this razorpay_payment_id
    const dupSnap = await tx.get(
      db.collection('payments').where('razorpayPaymentId', '==', payload.razorpay_payment_id)
    );
    const alreadyCapturedElsewhere = dupSnap.docs.some(
      (d) => d.id !== payment.id && d.data().status === 'Successful'
    );
    if (alreadyCapturedElsewhere) {
      throw new ApiError(
        409,
        'Duplicate payment capture detected for this Razorpay transaction.',
        'DUPLICATE_PAYMENT'
      );
    }

    const orderRef = db.collection('orders').doc(payment.orderId);
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists) {
      throw new ApiError(404, 'Linked order not found.', 'ORDER_NOT_FOUND');
    }
    const order = formatOrderRecord(orderSnap);

    const creditTotal = Number(payment.amount || 0) + Number(payment.discount || 0);
    const nextPaid = Math.min(order.price, order.paidAmount + creditTotal);
    const nextBalance = Math.max(0, order.price - nextPaid);
    const nextPaymentStatus = nextBalance <= 0 ? 'Paid' : 'Partially Paid';
    const nextNegotiation = ['Awaiting Payment', 'Pending Review'].includes(
      order.negotiationStatus
    )
      ? 'Payment Completed'
      : order.negotiationStatus;

    const invoiceId = `INV-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    const now = admin.firestore.FieldValue.serverTimestamp();
    const verifiedDate = nowDisplayDate();
    const verifiedTime = nowDisplayTime();

    const updatedPayment = {
      ...payment,
      invoiceId,
      invoiceNumber: invoiceId,
      razorpayPaymentId: payload.razorpay_payment_id,
      razorpaySignatureVerified: true,
      status: 'Successful',
      date: verifiedDate,
      time: verifiedTime,
      paidAt: now,
      updatedAt: now,
      auditLog: [
        ...(payment.auditLog || []),
        {
          event: 'Signature Verified & Captured',
          status: 'Successful',
          razorpayPaymentId: payload.razorpay_payment_id,
          timestamp: new Date().toISOString(),
        },
      ],
    };

    const nextTimeline = [
      ...order.timeline,
      {
        stage: `Payment Verified (₹${Number(payment.amount).toLocaleString('en-IN')})`,
        time: `${verifiedDate} ${verifiedTime}`,
        note: `Invoice ${invoiceId} generated (${nextPaymentStatus}).`,
      },
    ];
    if (!order.orderConfirmed) {
      nextTimeline.push({
        stage: 'Order Confirmed',
        time: `${verifiedDate} ${verifiedTime}`,
        note: 'Payment received. Your bespoke order is now confirmed for tailoring.',
      });
    }

    tx.set(paymentRef, updatedPayment, { merge: true });
    tx.set(
      orderRef,
      {
        paidAmount: nextPaid,
        paid: nextPaid,
        balanceDue: nextBalance,
        paymentStatus: nextPaymentStatus,
        negotiationStatus: nextNegotiation,
        orderConfirmed: true,
        confirmedAt: order.confirmedAt || now,
        timeline: nextTimeline,
        updatedAt: now,
      },
      { merge: true }
    );

    return {
      payment: updatedPayment,
      alreadyVerified: false,
      orderSnapshot: {
        ...order,
        paidAmount: nextPaid,
        paid: nextPaid,
        balanceDue: nextBalance,
        paymentStatus: nextPaymentStatus,
        negotiationStatus: nextNegotiation,
        orderConfirmed: true,
      },
    };
  });

  if (!result.alreadyVerified && result.orderSnapshot?.customerEmail) {
    await sendOrderStatusUpdateEmail(
      {
        order: result.orderSnapshot,
        statusTitle: 'Payment Verified & Order Confirmed',
        note: `Payment of ₹${Number(result.payment.amount).toLocaleString('en-IN')} (${result.payment.invoiceId}) verified. Your bespoke order is now confirmed for tailoring.`,
      },
      emailSender
    );
  }

  return { payment: result.payment, alreadyVerified: result.alreadyVerified };
}

export async function markPaymentFailedOrCancelled(authContext, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('payments').doc(payload.paymentRecordId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new ApiError(404, 'Payment record not found.', 'PAYMENT_NOT_FOUND');
  }
  const payment = snap.data();
  if (payment.userId !== authContext.uid && authContext.role !== 'admin') {
    throw new ApiError(403, 'Forbidden.', 'FORBIDDEN');
  }
  if (payment.status === 'Successful') {
    return { id: snap.id, ...payment };
  }

  const next = {
    ...payment,
    status: 'Failed',
    failureReason: payload.reason,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    auditLog: [
      ...(payment.auditLog || []),
      {
        event: 'Payment Failed / Cancelled',
        status: 'Failed',
        reason: payload.reason,
        timestamp: new Date().toISOString(),
      },
    ],
  };
  await ref.set(next, { merge: true });
  return { id: snap.id, ...next };
}

export async function processRazorpayWebhook(
  rawBodyBuffer,
  signatureHeader,
  { dbOverride = null, webhookSecretOverride = null } = {}
) {
  const secret = webhookSecretOverride || env.razorpay.webhookSecret;
  if (!secret) {
    throw new ApiError(503, 'Webhook secret not configured.', 'WEBHOOK_UNCONFIGURED');
  }
  const rawString = Buffer.isBuffer(rawBodyBuffer)
    ? rawBodyBuffer.toString('utf8')
    : String(rawBodyBuffer || '');

  if (!verifyHmacSignature(rawString, signatureHeader, secret)) {
    throw new ApiError(400, 'Invalid Razorpay webhook signature.', 'INVALID_WEBHOOK_SIGNATURE');
  }

  const eventPayload = JSON.parse(rawString);
  const eventType = eventPayload.event;
  const entity = eventPayload?.payload?.payment?.entity || {};
  const rzOrderId = entity.order_id;
  if (!rzOrderId) return { handled: false, event: eventType };

  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('payments').where('razorpayOrderId', '==', rzOrderId).get();
  if (snap.empty) return { handled: false, event: eventType };

  const payDoc = snap.docs[0];
  const payment = payDoc.data();

  if (eventType === 'payment.captured' && payment.status !== 'Successful') {
    const orderRef = db.collection('orders').doc(payment.orderId);
    await db.runTransaction(async (tx) => {
      const freshPay = await tx.get(payDoc.ref);
      if (freshPay.data()?.status === 'Successful') return;
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists) return;
      const order = formatOrderRecord(orderSnap);
      const nextPaid = Math.min(order.price, order.paidAmount + Number(payment.amount || 0));
      const nextBalance = Math.max(0, order.price - nextPaid);
      const nextNegotiation = ['Awaiting Payment', 'Pending Review'].includes(
        order.negotiationStatus
      )
        ? 'Payment Completed'
        : order.negotiationStatus;
      const invoiceId = payment.invoiceNumber || `INV-2026-${Math.floor(1000 + Math.random() * 8999)}`;
      const now = admin.firestore.FieldValue.serverTimestamp();
      const nextTimeline = [...order.timeline];
      if (!order.orderConfirmed) {
        nextTimeline.push({
          stage: 'Order Confirmed',
          time: `${nowDisplayDate()} ${nowDisplayTime()}`,
          note: `Razorpay payment captured (${invoiceId}). Order confirmed.`,
        });
      }
      tx.set(
        payDoc.ref,
        {
          status: 'Successful',
          razorpayPaymentId: entity.id || '',
          razorpaySignatureVerified: true,
          invoiceId,
          invoiceNumber: invoiceId,
          updatedAt: now,
        },
        { merge: true }
      );
      tx.set(
        orderRef,
        {
          paidAmount: nextPaid,
          paid: nextPaid,
          balanceDue: nextBalance,
          paymentStatus: nextBalance <= 0 ? 'Paid' : 'Partially Paid',
          negotiationStatus: nextNegotiation,
          orderConfirmed: true,
          confirmedAt: order.confirmedAt || now,
          timeline: nextTimeline,
          updatedAt: now,
        },
        { merge: true }
      );
    });
  } else if (eventType === 'payment.failed' && payment.status === 'Pending') {
    await payDoc.ref.set(
      {
        status: 'Failed',
        failureReason: entity.error_description || 'Failed at gateway',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  } else if (eventType === 'refund.processed') {
    await payDoc.ref.set(
      {
        status: 'Refunded',
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
  }

  return { handled: true, event: eventType, paymentId: payDoc.id };
}

export async function listPaymentsForCaller(authContext, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap =
    authContext.role === 'admin'
      ? await db.collection('payments').get()
      : await db.collection('payments').where('userId', '==', authContext.uid).get();

  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function recordOfflinePaymentOrRefund(payload, adminAuth, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const orderRef = db.collection('orders').doc(payload.orderId);

  return db.runTransaction(async (tx) => {
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists) {
      throw new ApiError(404, 'Order not found.', 'ORDER_NOT_FOUND');
    }
    const order = formatOrderRecord(orderSnap);
    const isRefund = payload.type === 'Refunds';
    const amt = Number(payload.amount);

    const nextPaid = isRefund
      ? Math.max(0, order.paidAmount - amt)
      : Math.min(order.price, order.paidAmount + amt);
    const nextBalance = Math.max(0, order.price - nextPaid);

    const payId = `PAY-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;
    const invoiceId = `INV-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    const now = admin.firestore.FieldValue.serverTimestamp();

    const record = {
      id: payId,
      paymentNumber: payId,
      invoiceId,
      invoiceNumber: invoiceId,
      orderId: order.id,
      userId: order.userId,
      customerName: payload.customerName || order.customerName,
      description: `${isRefund ? 'Refund' : payload.type} — ${order.garmentName}`,
      type: payload.type,
      method: payload.method,
      gateway: 'offline',
      amount: amt,
      discount: 0,
      status: isRefund ? 'Refunded' : 'Successful',
      adminStatus: isRefund ? 'Refunds' : 'Received',
      date: nowDisplayDate(),
      time: nowDisplayTime(),
      recordedBy: adminAuth.email || 'admin',
      createdAt: now,
      updatedAt: now,
    };

    const nextNegotiation =
      !isRefund && nextPaid > 0 && ['Awaiting Payment', 'Pending Review'].includes(order.negotiationStatus)
        ? 'Payment Completed'
        : order.negotiationStatus;

    const nextTimeline = [...order.timeline];
    if (!isRefund && nextPaid > 0) {
      nextTimeline.push({
        stage: `Studio Payment Recorded (₹${amt.toLocaleString('en-IN')})`,
        time: `${nowDisplayDate()} ${nowDisplayTime()}`,
        note: `Invoice ${invoiceId} (${payload.method}).`,
      });
      if (!order.orderConfirmed) {
        nextTimeline.push({
          stage: 'Order Confirmed',
          time: `${nowDisplayDate()} ${nowDisplayTime()}`,
          note: 'Payment received at studio. Order confirmed for tailoring.',
        });
      }
    }

    tx.set(db.collection('payments').doc(payId), record);
    tx.set(
      orderRef,
      {
        paidAmount: nextPaid,
        paid: nextPaid,
        balanceDue: nextBalance,
        paymentStatus: isRefund
          ? 'Refunded'
          : nextBalance <= 0
            ? 'Paid'
            : 'Partially Paid',
        negotiationStatus: nextNegotiation,
        ...(!isRefund && nextPaid > 0
          ? { orderConfirmed: true, confirmedAt: order.confirmedAt || now }
          : {}),
        timeline: nextTimeline,
        updatedAt: now,
      },
      { merge: true }
    );

    return record;
  });
}

export async function listSavedPaymentMethods(uid, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('users').doc(uid).collection('payment_methods').get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function addSavedPaymentMethod(uid, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const colRef = db.collection('users').doc(uid).collection('payment_methods');
  const existing = await colRef.get();
  const masked =
    payload.category === 'Card'
      ? `•••• •••• •••• ${payload.identifier.replace(/\D/g, '').slice(-4) || '0000'}`
      : payload.identifier.trim();

  const ref = colRef.doc();
  const item = {
    id: ref.id,
    category: payload.category,
    label: payload.label,
    masked,
    isDefault: existing.empty,
    createdAt: admin.firestore.FieldValue.serverTimestamp(),
  };
  await ref.set(item);
  return listSavedPaymentMethods(uid, db);
}

export async function setDefaultSavedPaymentMethod(uid, methodId, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const colRef = db.collection('users').doc(uid).collection('payment_methods');
  const snap = await colRef.get();
  const batch = db.batch();
  snap.docs.forEach((doc) => {
    batch.set(doc.ref, { isDefault: doc.id === methodId }, { merge: true });
  });
  await batch.commit();
  return listSavedPaymentMethods(uid, db);
}

export async function removeSavedPaymentMethod(uid, methodId, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  await db.collection('users').doc(uid).collection('payment_methods').doc(methodId).delete();
  return listSavedPaymentMethods(uid, db);
}

export async function generateInvoicePdfBuffer(authContext, paymentOrInvoiceId, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  let paySnap = await db.collection('payments').doc(paymentOrInvoiceId).get();
  if (!paySnap.exists) {
    const byInv = await db
      .collection('payments')
      .where('invoiceId', '==', paymentOrInvoiceId)
      .get();
    if (!byInv.empty) paySnap = byInv.docs[0];
  }
  if (!paySnap.exists) {
    throw new ApiError(404, 'Invoice record not found.', 'INVOICE_NOT_FOUND');
  }
  const payment = { id: paySnap.id, ...paySnap.data() };
  if (authContext.role !== 'admin' && payment.userId !== authContext.uid) {
    throw new ApiError(403, 'You cannot download another customer invoice.', 'FORBIDDEN');
  }
  if (!['Successful', 'Refunded'].includes(payment.status)) {
    throw new ApiError(
      400,
      'Receipts are generated only for verified transactions.',
      'PAYMENT_NOT_VERIFIED'
    );
  }

  const shopSnap = await db.collection('settings').doc('shop').get();
  const shop = shopSnap.exists ? shopSnap.data() : {};
  const shopTitle = `${shop.shopName || 'SHAPE'} — ${shop.tagline || 'MADE TO MEASURE'}`;
  const shopAddress = shop.address || 'SHAPE Custom Tailoring Studio';

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(20).text(shopTitle, { align: 'left' });
    doc.fontSize(10).fillColor('#555555').text(shopAddress);
    doc.moveDown();
    doc.fontSize(15).fillColor('#00131E').text(`Tax Invoice: ${payment.invoiceId || payment.id}`);
    doc.fontSize(10).text(`Transaction ID: ${payment.id}`);
    doc.text(`Order ID: #${payment.orderId}`);
    doc.text(`Customer: ${payment.customerName}`);
    doc.text(`Date: ${payment.date} ${payment.time || ''}`);
    doc.text(`Method: ${payment.method}`);
    doc.text(`Status: ${payment.status}`);
    doc.moveDown();
    doc.fontSize(12).text(`Description: ${payment.description}`);
    doc.fontSize(14).text(`Amount Paid: INR ${Number(payment.amount).toLocaleString('en-IN')}`);
    doc.end();
  });
}
