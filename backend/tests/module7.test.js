import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { createVerifyFirebaseToken } from '../src/middleware/auth.js';
import {
  createCustomerOrderRecord,
  updateAdminOrderRecord,
} from '../src/services/orderService.js';
import {
  addSavedPaymentMethod,
  createRazorpayPaymentOrder,
  generateInvoicePdfBuffer,
  listPaymentsForCaller,
  listSavedPaymentMethods,
  processRazorpayWebhook,
  recordOfflinePaymentOrRefund,
  validateCouponRecord,
  verifyAndCaptureRazorpayPayment,
} from '../src/services/paymentService.js';

async function startTestServer(app) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

function createPaymentMemoryDb() {
  const collections = {
    orders: new Map(),
    quotations: new Map(),
    payments: new Map(),
    coupons: new Map(),
    users: new Map(),
  };
  let seq = 1;

  function ensure(col) {
    if (!collections[col]) collections[col] = new Map();
    return collections[col];
  }

  function makeRef(col, id, subCol = null, subId = null) {
    const docId = id || `id-${seq++}`;
    return {
      id: subId || docId,
      async get() {
        if (subCol) {
          const map = ensure(`${col}:${docId}:${subCol}`);
          const d = map.get(subId);
          return { id: subId, exists: Boolean(d), data: () => d };
        }
        const data = ensure(col).get(docId);
        return { id: docId, exists: Boolean(data), data: () => data };
      },
      async set(data, opts) {
        if (subCol) {
          const map = ensure(`${col}:${docId}:${subCol}`);
          const prev = opts?.merge ? map.get(subId) || {} : {};
          map.set(subId, { ...prev, ...data });
          return;
        }
        const prev = opts?.merge ? ensure(col).get(docId) || {} : {};
        ensure(col).set(docId, { ...prev, ...data });
      },
      collection(childCol) {
        return {
          doc(cid) {
            const nextId = cid || `sub-${seq++}`;
            return makeRef(col, docId, childCol, nextId);
          },
          async get() {
            const map = ensure(`${col}:${docId}:${childCol}`);
            const docs = Array.from(map.entries()).map(([k, v]) => ({
              id: k,
              ref: makeRef(col, docId, childCol, k),
              data: () => v,
            }));
            return { empty: docs.length === 0, docs };
          },
        };
      },
    };
  }

  return {
    collections,
    collection(col) {
      ensure(col);
      return {
        doc: (id) => makeRef(col, id),
        async get() {
          const docs = Array.from(ensure(col).entries()).map(([id, data]) => ({
            id,
            ref: makeRef(col, id),
            data: () => data,
          }));
          return { empty: docs.length === 0, docs };
        },
        where(field, _op, value) {
          return {
            async get() {
              const docs = Array.from(ensure(col).entries())
                .filter(([, data]) => data[field] === value)
                .map(([id, data]) => ({
                  id,
                  ref: makeRef(col, id),
                  data: () => data,
                }));
              return { empty: docs.length === 0, docs };
            },
          };
        },
      };
    },
    async runTransaction(fn) {
      const tx = {
        get: (target) => target.get(),
        set: (ref, data, opts) => ref.set(data, opts),
      };
      return fn(tx);
    },
  };
}

test('Module 7: Razorpay Order Creation, Signature Verification, Replay Protection, Webhooks & PDF Invoices', async () => {
  const db = createPaymentMemoryDb();
  const TEST_SECRET = 'rzp_test_secret_123';
  const WEBHOOK_SECRET = 'whsec_test_456';

  await db.collection('coupons').doc('SHAPE10').set({
    code: 'SHAPE10',
    discountType: 'percent',
    value: 10,
    maxDiscount: 1000,
    minOrderAmount: 2000,
    active: true,
  });

  await db.collection('orders').doc('TS-LOCKED').set({
    id: 'TS-LOCKED',
    userId: 'cust-1',
    garmentName: 'Pending Quote Suit',
    price: 15000,
    paidAmount: 0,
    negotiationStatus: 'Awaiting Customer Approval',
  });

    await db.collection('orders').doc('TS-PENDING-REVIEW').set({
    id: 'TS-PENDING-REVIEW',
    userId: 'cust-1',
    customerName: 'Arjun Mehta',
    garmentName: 'Pending Review Suit',
    price: 12000,
    paidAmount: 0,
    negotiationStatus: 'Pending Review',
    orderConfirmed: false,
    timeline: [],
  });

  await db.collection('orders').doc('TS-APPROVED').set({
    id: 'TS-APPROVED',
    userId: 'cust-1',
    customerName: 'Arjun Mehta',
    garmentName: 'Savile Midnight Suit',
    price: 18500,
    paidAmount: 0,
    negotiationStatus: 'Awaiting Payment',
    timeline: [],
  });

  const mockRazorpay = {
    orders: {
      async create(opts) {
        return { id: 'order_rzp_001', amount: opts.amount, currency: opts.currency };
      },
    },
  };

  const mockVerify = createVerifyFirebaseToken(async (token) => {
    if (token === 'cust-1') return { uid: 'cust-1', email: 'arjun@example.com' };
    if (token === 'cust-2') return { uid: 'cust-2', email: 'other@example.com' };
    if (token === 'admin-1') return { uid: 'admin-1', email: 'viveknamburi95@gmail.com', role: 'admin', admin: true };
    throw new Error('Unauthorized');
  });

  const app = createApp({
    verifyFirebaseToken: mockVerify,
    orderDeps: {
      createCustomerOrderRecord: (auth, p) => createCustomerOrderRecord(auth, p, db),
      updateAdminOrderRecord: (id, p) => updateAdminOrderRecord(id, p, db),
    },
    paymentDeps: {
      validateCouponRecord: (code, amt) => validateCouponRecord(code, amt, db),
      createRazorpayPaymentOrder: (auth, p) =>
        createRazorpayPaymentOrder(auth, p, {
          dbOverride: db,
          razorpayClientOverride: mockRazorpay,
          razorpayKeyIdOverride: 'rzp_test_key_123',
        }),
      verifyAndCaptureRazorpayPayment: (auth, p) =>
        verifyAndCaptureRazorpayPayment(auth, p, {
          dbOverride: db,
          keySecretOverride: TEST_SECRET,
        }),
      processRazorpayWebhook: (raw, sig) =>
        processRazorpayWebhook(raw, sig, {
          dbOverride: db,
          webhookSecretOverride: WEBHOOK_SECRET,
        }),
      listPaymentsForCaller: (auth) => listPaymentsForCaller(auth, db),
      generateInvoicePdfBuffer: (auth, id) => generateInvoicePdfBuffer(auth, id, db),
      listSavedPaymentMethods: (uid) => listSavedPaymentMethods(uid, db),
      addSavedPaymentMethod: (uid, p) => addSavedPaymentMethod(uid, p, db),
      recordOfflinePaymentOrRefund: (p, adminAuth) =>
        recordOfflinePaymentOrRefund(p, adminAuth, db),
    },
  });

  const { baseUrl, close } = await startTestServer(app);
  try {
    // 1. Unapproved quotation and Pending Review orders cannot initiate payment -> 400
    const lockedRes = await fetch(`${baseUrl}/api/payments/create-order`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: 'TS-LOCKED', amountMode: 'full' }),
    });
    assert.equal(lockedRes.status, 400);

    const pendingRes = await fetch(`${baseUrl}/api/payments/create-order`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: 'TS-PENDING-REVIEW', amountMode: 'full' }),
    });
    assert.equal(pendingRes.status, 400);

    // 1b. Admin confirms TS-PENDING-REVIEW -> negotiationStatus becomes Awaiting Payment -> payment unlocks
    const adminConfirmRes = await fetch(`${baseUrl}/api/admin/orders/TS-PENDING-REVIEW`, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer admin-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ agreedTotal: 12500, confirmOrder: true }),
    });
    assert.equal(adminConfirmRes.status, 200);
    const adminConfirmedOrder = (await adminConfirmRes.json()).data.order;
    assert.equal(adminConfirmedOrder.negotiationStatus, 'Awaiting Payment');
    assert.equal(adminConfirmedOrder.orderConfirmed, false);

    const unlockedCreate = await fetch(`${baseUrl}/api/payments/create-order`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: 'TS-PENDING-REVIEW', amountMode: 'full' }),
    });
    assert.equal(unlockedCreate.status, 201);
    const unlockedJson = await unlockedCreate.json();
    const unlockedSig = crypto
      .createHmac('sha256', TEST_SECRET)
      .update(`${unlockedJson.data.razorpayOrderId}|pay_confirm_001`)
      .digest('hex');
    const unlockedVerify = await fetch(`${baseUrl}/api/payments/verify`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentRecordId: unlockedJson.data.paymentRecordId,
        razorpay_order_id: unlockedJson.data.razorpayOrderId,
        razorpay_payment_id: 'pay_confirm_001',
        razorpay_signature: unlockedSig,
      }),
    });
    assert.equal(unlockedVerify.status, 200);
    const finalConfirmedOrder = (await db.collection('orders').doc('TS-PENDING-REVIEW').get()).data();
    assert.equal(finalConfirmedOrder.orderConfirmed, true);
    assert.equal(finalConfirmedOrder.negotiationStatus, 'Payment Completed');
    assert.equal(finalConfirmedOrder.paymentStatus, 'Paid');

    // 2. Approved order creates Razorpay order with server-applied SHAPE10 discount (18500 - 1000 = 17500)
    const createRes = await fetch(`${baseUrl}/api/payments/create-order`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: 'TS-APPROVED',
        amountMode: 'full',
        couponCode: 'SHAPE10',
        methodCategory: 'UPI',
      }),
    });
    assert.equal(createRes.status, 201);
    const createJson = await createRes.json();
    assert.equal(createJson.data.amountInr, 17500);
    assert.equal(createJson.data.amountPaise, 1750000);
    const { paymentRecordId, razorpayOrderId } = createJson.data;

    // 3. Tampered signature rejected -> 400 INVALID_PAYMENT_SIGNATURE
    const badSig = await fetch(`${baseUrl}/api/payments/verify`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentRecordId,
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: 'pay_test_999',
        razorpay_signature: 'tampered_sig',
      }),
    });
    assert.equal(badSig.status, 400);
    assert.equal((await db.collection('orders').doc('TS-APPROVED').get()).data().paidAmount, 0);

    // 4. Valid HMAC signature captures payment and marks order Paid
    const validSig = crypto
      .createHmac('sha256', TEST_SECRET)
      .update(`${razorpayOrderId}|pay_test_999`)
      .digest('hex');

    const okVerify = await fetch(`${baseUrl}/api/payments/verify`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentRecordId,
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: 'pay_test_999',
        razorpay_signature: validSig,
      }),
    });
    assert.equal(okVerify.status, 200);
    const okJson = await okVerify.json();
    assert.equal(okJson.data.payment.status, 'Successful');
    const approvedOrder = (await db.collection('orders').doc('TS-APPROVED').get()).data();
    assert.equal(approvedOrder.paidAmount, 18500);
    assert.equal(approvedOrder.orderConfirmed, true);
    assert.equal(approvedOrder.negotiationStatus, 'Payment Completed');

    // 5. Duplicate verify replay is idempotent (paidAmount stays 18500, never 37000)
    const replay = await fetch(`${baseUrl}/api/payments/verify`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        paymentRecordId,
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: 'pay_test_999',
        razorpay_signature: validSig,
      }),
    });
    assert.equal(replay.status, 200);
    assert.equal((await replay.json()).data.alreadyVerified, true);
    assert.equal((await db.collection('orders').doc('TS-APPROVED').get()).data().paidAmount, 18500);

    // 6. PDF invoice downloadable by owner (200 application/pdf), blocked for cust-2 (403)
    const otherPdf = await fetch(`${baseUrl}/api/payments/${paymentRecordId}/invoice-pdf`, {
      headers: { Authorization: 'Bearer cust-2' },
    });
    assert.equal(otherPdf.status, 403);

    const ownerPdf = await fetch(`${baseUrl}/api/payments/${paymentRecordId}/invoice-pdf`, {
      headers: { Authorization: 'Bearer cust-1' },
    });
    assert.equal(ownerPdf.status, 200);
    assert.equal(ownerPdf.headers.get('content-type'), 'application/pdf');
    const pdfBytes = Buffer.from(await ownerPdf.arrayBuffer());
    assert.equal(pdfBytes.subarray(0, 4).toString(), '%PDF');

    // 7. Reject raw full card number in saved methods -> 400
    const rawCardAttempt = await fetch(`${baseUrl}/api/payments/methods`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'Card',
        label: 'Visa',
        identifier: '4111222233334444',
      }),
    });
    assert.equal(rawCardAttempt.status, 400);

    // 8. Webhook HMAC verification works
    const whBody = JSON.stringify({
      event: 'payment.captured',
      payload: { payment: { entity: { id: 'pay_test_999', order_id: razorpayOrderId } } },
    });
    const whSig = crypto.createHmac('sha256', WEBHOOK_SECRET).update(whBody).digest('hex');
    const whRes = await fetch(`${baseUrl}/api/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': whSig },
      body: whBody,
    });
    assert.equal(whRes.status, 200);
  } finally {
    await close();
  }
});
