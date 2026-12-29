import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { createVerifyFirebaseToken } from '../src/middleware/auth.js';
import {
  getAdminDashboardAndReports,
  listAdminCustomers,
  saveShopSettingsRecord,
  toggleAdminCustomerActive,
} from '../src/services/adminOpsService.js';
import {
  createInventoryItem,
  listInventoryAndMovements,
  recordInventoryMovement,
} from '../src/services/inventoryService.js';
import {
  listNotificationsForCaller,
  sendAdminNotification,
} from '../src/services/notificationService.js';
import {
  listAdminReviews,
  listPublicReviews,
  moderateReviewRecord,
  submitCustomerReview,
} from '../src/services/reviewService.js';

async function startTestServer(app) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

function createOpsMemoryDb() {
  const collections = {
    inventory: new Map(),
    stock_movements: new Map(),
    reviews: new Map(),
    orders: new Map(),
    notifications: new Map(),
    users: new Map(),
    appointments: new Map(),
    payments: new Map(),
    settings: new Map(),
  };

  function ensure(col) {
    if (!collections[col]) collections[col] = new Map();
    return collections[col];
  }

  function makeRef(col, id) {
    return {
      id,
      async get() {
        const data = ensure(col).get(id);
        return { id, exists: Boolean(data), data: () => data };
      },
      async set(data, opts) {
        const prev = opts?.merge ? ensure(col).get(id) || {} : {};
        ensure(col).set(id, { ...prev, ...data });
      },
      async delete() {
        ensure(col).delete(id);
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
        get: (ref) => ref.get(),
        set: (ref, data, opts) => ref.set(data, opts),
      };
      return fn(tx);
    },
  };
}

test('Module 8: Inventory non-negative stock, Review eligibility, Duplicate notification guard & Analytics', async () => {
  const db = createOpsMemoryDb();
  await db.collection('users').doc('cust-1').set({ uid: 'cust-1', name: 'Arjun', email: 'arjun@example.com', role: 'customer', active: true });
  await db.collection('orders').doc('ORD-PENDING').set({
    id: 'ORD-PENDING',
    userId: 'cust-1',
    garmentName: 'Suit',
    adminStatus: 'stitching',
    amount: 16000,
    paidAmount: 8000,
    dueDate: '2026-12-30',
  });
  await db.collection('orders').doc('ORD-DONE').set({
    id: 'ORD-DONE',
    userId: 'cust-1',
    customerName: 'Arjun',
    garmentName: 'Completed Shirt',
    category: 'Tailored Shirts',
    adminStatus: 'completed',
    amount: 3400,
    paidAmount: 3400,
    dueDate: '2026-12-20',
  });
  await db.collection('payments').doc('PAY-1').set({ id: 'PAY-1', amount: 11400, status: 'Successful' });

  const mockVerify = createVerifyFirebaseToken(async (token) => {
    if (token === 'cust-1') return { uid: 'cust-1', email: 'arjun@example.com' };
    if (token === 'admin-1') return { uid: 'admin-1', email: 'viveknamburi95@gmail.com', role: 'admin', admin: true };
    throw new Error('Unauthorized');
  });

  const app = createApp({
    verifyFirebaseToken: mockVerify,
    opsDeps: {
      listInventoryAndMovements: () => listInventoryAndMovements(db),
      createInventoryItem: (p) => createInventoryItem(p, db),
      recordInventoryMovement: (id, p) => recordInventoryMovement(id, p, db),
      listPublicReviews: () => listPublicReviews(db),
      listAdminReviews: () => listAdminReviews(db),
      submitCustomerReview: (auth, p) => submitCustomerReview(auth, p, db),
      moderateReviewRecord: (id, p) => moderateReviewRecord(id, p, db),
      listNotificationsForCaller: (auth) => listNotificationsForCaller(auth, db),
      sendAdminNotification: (p) =>
        sendAdminNotification(p, {
          dbOverride: db,
          emailSender: async () => ({ sent: true, id: 'mock-email-1' }),
        }),
      listAdminCustomers: () => listAdminCustomers(db),
      toggleAdminCustomerActive: (id) => toggleAdminCustomerActive(id, db),
      getAdminDashboardAndReports: () => getAdminDashboardAndReports(db),
      saveShopSettingsRecord: (p) => saveShopSettingsRecord(p, db),
    },
  });

  const { baseUrl, close } = await startTestServer(app);
  try {
    // 1. Inventory creation & non-negative stock out guard
    const invCreate = await fetch(`${baseUrl}/api/admin/inventory`, {
      method: 'POST',
      headers: { Authorization: 'Bearer admin-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Super 120s Wool', category: 'Fabrics', unit: 'meters', quantity: 5, reorderLevel: 3, unitPrice: 2000 }),
    });
    assert.equal(invCreate.status, 201);
    const invId = (await invCreate.json()).data.item.id;

    const overOut = await fetch(`${baseUrl}/api/admin/inventory/${invId}/movement`, {
      method: 'POST',
      headers: { Authorization: 'Bearer admin-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'out', deltaQty: 10, reference: 'ORD-PENDING' }),
    });
    assert.equal(overOut.status, 400);

    const validOut = await fetch(`${baseUrl}/api/admin/inventory/${invId}/movement`, {
      method: 'POST',
      headers: { Authorization: 'Bearer admin-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'out', deltaQty: 3, reference: 'ORD-PENDING' }),
    });
    assert.equal(validOut.status, 200);
    assert.equal((await validOut.json()).data.item.quantity, 2);

    // 2. Review eligibility: uncompleted order rejected (400), completed order accepted (201) -> Pending -> Published
    const badRev = await fetch(`${baseUrl}/api/reviews`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: 'ORD-PENDING', rating: 5, comment: 'Too early!' }),
    });
    assert.equal(badRev.status, 400);

    const goodRev = await fetch(`${baseUrl}/api/reviews`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: 'ORD-DONE', rating: 5, comment: 'Impeccable collar roll and fit!' }),
    });
    assert.equal(goodRev.status, 201);
    const revId = (await goodRev.json()).data.review.id;

    // Pending review hidden from public endpoint
    assert.equal((await (await fetch(`${baseUrl}/api/reviews`)).json()).data.reviews.length, 0);

    await fetch(`${baseUrl}/api/admin/reviews/${revId}`, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer admin-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Published', featured: true }),
    });
    assert.equal((await (await fetch(`${baseUrl}/api/reviews`)).json()).data.reviews.length, 1);

    // 3. Duplicate notification guard
    const n1 = await fetch(`${baseUrl}/api/admin/notifications/send`, {
      method: 'POST',
      headers: { Authorization: 'Bearer admin-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'Order Status Update',
        title: 'Shirt Ready',
        recipient: 'Arjun',
        toEmail: 'arjun@example.com',
        channel: 'Email',
      }),
    });
    assert.equal(n1.status, 201);

    const nDup = await fetch(`${baseUrl}/api/admin/notifications/send`, {
      method: 'POST',
      headers: { Authorization: 'Bearer admin-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'Order Status Update',
        title: 'Shirt Ready',
        recipient: 'Arjun',
        toEmail: 'arjun@example.com',
        channel: 'Email',
      }),
    });
    assert.equal(nDup.status, 409);

    // 4. Live dashboard metrics & customer toggle RBAC
    const custBlocked = await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: 'Bearer cust-1' },
    });
    assert.equal(custBlocked.status, 403);

    const dash = await (await fetch(`${baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: 'Bearer admin-1' },
    })).json();
    assert.equal(dash.data.metrics.totalOrders, 2);
    assert.equal(dash.data.metrics.collectedRevenue, 11400);
    assert.equal(dash.data.metrics.lowStockCount, 1);
  } finally {
    await close();
  }
});
