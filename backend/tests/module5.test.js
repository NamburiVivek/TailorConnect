import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { createVerifyFirebaseToken } from '../src/middleware/auth.js';
import {
  addOrderMessageOrAlteration,
  bulkAdvanceAdminOrders,
  createCustomerOrderRecord,
  getOrderByIdForCaller,
  listOrdersForCaller,
  updateAdminOrderRecord,
} from '../src/services/orderService.js';
import {
  createQuotationRequestRecord,
  listQuotationsForCaller,
  respondToQuotationByCustomer,
  updateQuotationByAdmin,
} from '../src/services/quotationService.js';

async function startTestServer(app) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

function createOrderMemoryDb() {
  const collections = {
    users: new Map(),
    orders: new Map(),
    quotations: new Map(),
  };
  let seq = 1;

  function ensure(col) {
    if (!collections[col]) collections[col] = new Map();
    return collections[col];
  }

  function makeRef(col, id) {
    const docId = id || `id-${seq++}`;
    return {
      id: docId,
      path: `${col}/${docId}`,
      async get() {
        const data = ensure(col).get(docId);
        return { id: docId, exists: Boolean(data), data: () => data };
      },
      async set(data, opts) {
        const prev = opts?.merge ? ensure(col).get(docId) || {} : {};
        ensure(col).set(docId, { ...prev, ...data });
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
            data: () => data,
          }));
          return { empty: docs.length === 0, docs };
        },
        where(field, _op, value) {
          return {
            async get() {
              const docs = Array.from(ensure(col).entries())
                .filter(([, data]) => data[field] === value)
                .map(([id, data]) => ({ id, data: () => data }));
              return { empty: docs.length === 0, docs };
            },
          };
        },
      };
    },
    batch() {
      const ops = [];
      return {
        set(ref, data, opts) {
          ops.push(() => ref.set(data, opts));
        },
        async commit() {
          for (const fn of ops) await fn();
        },
      };
    },
  };
}

test('Module 5: Order placement, Price Negotiation, Quotation Sync, Internal Notes Isolation & Production Stages', async () => {
  const db = createOrderMemoryDb();
  await db.collection('users').doc('cust-1').set({ uid: 'cust-1', name: 'Arjun', email: 'arjun@example.com' });
  const sentEmails = [];
  const mockEmailSender = async (mail) => {
    sentEmails.push(mail);
    return { sent: true, id: `mail-${sentEmails.length}` };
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
      createCustomerOrderRecord: (auth, payload) =>
        createCustomerOrderRecord(auth, payload, db, {
          emailSender: mockEmailSender,
          adminEmailOverride: 'viveknamburi95@gmail.com',
        }),
      listOrdersForCaller: (auth) => listOrdersForCaller(auth, db),
      getOrderByIdForCaller: (auth, id) => getOrderByIdForCaller(auth, id, db),
      addOrderMessageOrAlteration: (auth, id, payload) =>
        addOrderMessageOrAlteration(auth, id, payload, db),
      updateAdminOrderRecord: (id, payload) =>
        updateAdminOrderRecord(id, payload, db, { emailSender: mockEmailSender }),
      bulkAdvanceAdminOrders: (ids) =>
        bulkAdvanceAdminOrders(ids, db, { emailSender: mockEmailSender }),
    },
    quotationDeps: {
      createQuotationRequestRecord: (auth, payload) =>
        createQuotationRequestRecord(auth, payload, db),
      listQuotationsForCaller: (auth) => listQuotationsForCaller(auth, db),
      updateQuotationByAdmin: (id, payload, adminAuth) =>
        updateQuotationByAdmin(id, payload, adminAuth, db),
      respondToQuotationByCustomer: (auth, id, payload) =>
        respondToQuotationByCustomer(auth, id, payload, db),
    },
  });

  const { baseUrl, close } = await startTestServer(app);
  try {
    // 0. Customer without saved measurements or measurementsSnapshot cannot place order -> 400
    const noMeasRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        garmentName: 'Savile Midnight Suit',
        category: 'Suits & Blazers',
        fabric: 'Super 120s Wool',
        estimatedPrice: 18500,
      }),
    });
    assert.equal(noMeasRes.status, 400);
    assert.equal((await noMeasRes.json()).code, 'MEASUREMENTS_REQUIRED');

    // 1. Customer places custom order with valid measurements & reference image
    const orderRes = await fetch(`${baseUrl}/api/orders`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        garmentName: 'Savile Midnight Suit',
        category: 'Suits & Blazers',
        fabric: 'Super 120s Wool',
        estimatedPrice: 18500,
        measurementsSnapshot: { chest: '100 cm', waist: '84 cm', shoulder: '46 cm' },
        referenceImages: [{ url: 'https://res.cloudinary.com/demo/image/upload/ref1.jpg', name: 'ref1.jpg' }],
      }),
    });
    assert.equal(orderRes.status, 201);
    const orderId = (await orderRes.json()).data.order.id;

    // 2. Customer requests linked quotation
    const quoteRes = await fetch(`${baseUrl}/api/quotations/request`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId,
        garment: 'Savile Midnight Suit',
        fabric: 'Super 120s Wool',
        basePrice: 16000,
        fabricRate: 1000,
      }),
    });
    assert.equal(quoteRes.status, 201);
    const quoteId = (await quoteRes.json()).data.quotation.id;

    // 3. Other customer blocked from viewing order -> 403
    const otherRes = await fetch(`${baseUrl}/api/orders/${orderId}`, {
      headers: { Authorization: 'Bearer cust-2' },
    });
    assert.equal(otherRes.status, 403);

    // 4. Customer blocked from updating quotation price -> 403
    const custEditQuote = await fetch(`${baseUrl}/api/admin/quotations/${quoteId}`, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ discount: 5000 }),
    });
    assert.equal(custEditQuote.status, 403);

    // 5. Admin negotiates & sends final quotation (server computes total) + sets internal notes
    const adminQuoteRes = await fetch(`${baseUrl}/api/admin/quotations/${quoteId}`, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer admin-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          { label: 'Bespoke Suit Tailoring', qty: 1, unitPrice: 16000 },
          { label: 'Super 120s Wool', qty: 1, unitPrice: 2000 },
        ],
        discount: 0,
        taxRate: 5,
        status: 'Sent',
      }),
    });
    assert.equal(adminQuoteRes.status, 200);
    const adminQuoteJson = await adminQuoteRes.json();
    // 18000 + 5% GST = 18900
    assert.equal(adminQuoteJson.data.quotation.finalTotal, 18900);

    // 6. Customer accepts quotation -> order negotiationStatus becomes 'Awaiting Payment' and price=18900
    const acceptRes = await fetch(`${baseUrl}/api/quotations/${quoteId}/respond`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision: 'Accepted' }),
    });
    assert.equal(acceptRes.status, 200);

    // 7. Admin updates internalNotes and production stage -> internalNotes hidden from customer
    await fetch(`${baseUrl}/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer admin-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'stitching',
        internalNotes: 'Secret tailor fitting note: taper waist 1cm',
      }),
    });

    const custOrderRes = await fetch(`${baseUrl}/api/orders/${orderId}`, {
      headers: { Authorization: 'Bearer cust-1' },
    });
    const custOrder = (await custOrderRes.json()).data.order;
    assert.equal(custOrder.price, 18900);
    assert.equal(custOrder.adminStatus, 'stitching');
    assert.equal(custOrder.negotiationStatus, 'In Production');
    assert.equal(custOrder.internalNotes, undefined);

    // 8. Bulk advance moves stitching -> finishing
    const bulkRes = await fetch(`${baseUrl}/api/admin/orders/bulk-advance`, {
      method: 'POST',
      headers: { Authorization: 'Bearer admin-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderIds: [orderId] }),
    });
    assert.equal(bulkRes.status, 200);
    assert.equal((await bulkRes.json()).data.advancedIds[0], orderId);

    // 9. Verify automatic emails: order placed (customer + admin), admin status update, bulk advance
    assert.equal(sentEmails.some((m) => m.to === 'arjun@example.com' && m.subject.includes('Received')), true);
    assert.equal(sentEmails.some((m) => m.to === 'viveknamburi95@gmail.com' && m.subject.includes('New SHAPE Order')), true);
    assert.equal(sentEmails.some((m) => m.to === 'arjun@example.com' && m.subject.includes('In Stitching')), true);
    assert.equal(sentEmails.some((m) => m.to === 'arjun@example.com' && m.subject.includes('Finishing')), true);
  } finally {
    await close();
  }
});
