import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { createVerifyFirebaseToken } from '../src/middleware/auth.js';
import { seedInitialDatabase } from '../src/scripts/seedInitialData.js';
import {
  createFabric,
  createProduct,
  createPublicEnquiry,
  duplicateProduct,
  listAllProducts,
  listPublicCategories,
  listPublicFabrics,
  listPublicProducts,
  updateProduct,
} from '../src/services/catalogService.js';

async function startTestServer(app) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

function createCatalogMemoryDb() {
  const collections = {};
  let seq = 1;

  function ensureCol(name) {
    if (!collections[name]) collections[name] = new Map();
    return collections[name];
  }

  function makeRef(colName, id) {
    const docId = id || `id-${seq++}`;
    return {
      id: docId,
      path: `${colName}/${docId}`,
      async get() {
        const data = ensureCol(colName).get(docId);
        return { id: docId, exists: Boolean(data), data: () => data };
      },
      async set(data, opts) {
        const prev = opts?.merge ? ensureCol(colName).get(docId) || {} : {};
        ensureCol(colName).set(docId, { ...prev, ...data });
      },
    };
  }

  return {
    collections,
    collection(colName) {
      ensureCol(colName);
      return {
        doc: (id) => makeRef(colName, id),
        async get() {
          const docs = Array.from(ensureCol(colName).entries()).map(([id, data]) => ({
            id,
            data: () => data,
          }));
          return { empty: docs.length === 0, docs };
        },
        where(field, _op, value) {
          return {
            async get() {
              const docs = Array.from(ensureCol(colName).entries())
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

test('Module 4: Public catalog, Admin CRUD RBAC, Enquiries & Seed idempotency', async () => {
  const db = createCatalogMemoryDb();
  const seedCounts = await seedInitialDatabase(db);
  assert.equal(seedCounts.categories, 8);
  assert.equal(seedCounts.fabrics, 6);

  const mockVerify = createVerifyFirebaseToken(async (token) => {
    if (token === 'cust-1') return { uid: 'cust-1', email: 'cust@example.com' };
    if (token === 'admin-1') return { uid: 'admin-1', email: 'viveknamburi95@gmail.com', role: 'admin', admin: true };
    throw new Error('Unauthorized');
  });

  const app = createApp({
    verifyFirebaseToken: mockVerify,
    catalogDeps: {
      listPublicCategories: () => listPublicCategories(db),
      listPublicProducts: (f) => listPublicProducts(f, db),
      listAllProducts: () => listAllProducts(db),
      createProduct: (p) => createProduct(p, db),
      updateProduct: (id, p) => updateProduct(id, p, db),
      duplicateProduct: (id) => duplicateProduct(id, db),
      listPublicFabrics: () => listPublicFabrics(db),
      createFabric: (p) => createFabric(p, db),
      createPublicEnquiry: (p) => createPublicEnquiry(p, db),
    },
  });

  const { baseUrl, close } = await startTestServer(app);
  try {
    // 1. Public reads work without auth
    const catsRes = await fetch(`${baseUrl}/api/catalog/categories`);
    assert.equal(catsRes.status, 200);
    assert.equal((await catsRes.json()).data.categories.length, 8);

    // 2. Customer blocked from admin product creation -> 403
    const custCreate = await fetch(`${baseUrl}/api/admin/products`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Unauthorized Suit', category: 'Suits & Blazers', price: 10000 }),
    });
    assert.equal(custCreate.status, 403);

    // 3. Admin creates draft product -> hidden from public active products, visible in admin
    const adminDraft = await fetch(`${baseUrl}/api/admin/products`, {
      method: 'POST',
      headers: { Authorization: 'Bearer admin-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Velvet Bandhgala Draft',
        category: 'Sherwanis & Bandhgalas',
        price: 24000,
        status: 'Draft',
      }),
    });
    assert.equal(adminDraft.status, 201);
    const createdId = (await adminDraft.json()).data.product.id;

    const pubProds = await (await fetch(`${baseUrl}/api/catalog/products`)).json();
    assert.equal(pubProds.data.products.some((p) => p.id === createdId), false);

    // 4. Duplicate product creates Draft copy
    const dupRes = await fetch(`${baseUrl}/api/admin/products/${createdId}/duplicate`, {
      method: 'POST',
      headers: { Authorization: 'Bearer admin-1' },
    });
    assert.equal(dupRes.status, 201);
    assert.match((await dupRes.json()).data.product.title, /\(Copy\)$/);

    // 5. Public enquiry saves to Firestore
    const enqRes = await fetch(`${baseUrl}/api/enquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rohan',
        email: 'rohan@example.com',
        message: 'Looking for wedding sherwani consultation.',
      }),
    });
    assert.equal(enqRes.status, 201);
    assert.equal(db.collections.enquiries.size, 1);
  } finally {
    await close();
  }
});
