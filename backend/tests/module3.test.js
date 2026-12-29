import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { createVerifyFirebaseToken } from '../src/middleware/auth.js';
import {
  createCustomerAddress,
  deleteCustomerAddress,
  listCustomerAddresses,
  updateCustomerAddress,
} from '../src/services/addressService.js';
import {
  toggleCustomerFavourite,
  updateCustomerProfileData,
} from '../src/services/customerAccountService.js';
import {
  createCustomerMeasurement,
  listCustomerMeasurements,
  setCurrentCustomerMeasurement,
  updateCustomerMeasurement,
} from '../src/services/measurementService.js';

async function startTestServer(app) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

function createInMemoryFirestore() {
  const collections = {
    users: new Map(),
    addresses: new Map(),
    measurements: new Map(),
  };
  let seq = 1;

  function makeDocRef(colName, id) {
    const docId = id || `doc-${seq++}`;
    return {
      id: docId,
      path: `${colName}/${docId}`,
      async get() {
        const data = collections[colName].get(docId);
        return { id: docId, exists: Boolean(data), data: () => data };
      },
      async set(data, opts) {
        const prev = opts?.merge ? collections[colName].get(docId) || {} : {};
        collections[colName].set(docId, { ...prev, ...data });
      },
      async delete() {
        collections[colName].delete(docId);
      },
    };
  }

  return {
    collections,
    collection(colName) {
      if (!collections[colName]) collections[colName] = new Map();
      return {
        doc(id) {
          return makeDocRef(colName, id);
        },
        where(field, _op, value) {
          return {
            async get() {
              const docs = [];
              for (const [id, data] of collections[colName].entries()) {
                if (data[field] === value) {
                  docs.push({
                    id,
                    ref: makeDocRef(colName, id),
                    data: () => data,
                  });
                }
              }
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
    async runTransaction(fn) {
      const tx = {
        get: (ref) => ref.get(),
        set: (ref, data, opts) => ref.set(data, opts),
      };
      return fn(tx);
    },
  };
}

test('Module 3: Profile, Addresses, Measurements, Favourites & Upload Security', async () => {
  const db = createInMemoryFirestore();
  await db.collection('users').doc('cust-1').set({
    uid: 'cust-1',
    email: 'arjun@example.com',
    name: 'Arjun',
    role: 'customer',
    favouriteDesignIds: [],
  });
  await db.collection('addresses').doc('addr-other').set({
    id: 'addr-other',
    userId: 'cust-2',
    label: 'Other User Home',
    recipient: 'Other',
    line1: '99 Private St',
    city: 'Mumbai',
    pincode: '400001',
  });

  const mockVerify = createVerifyFirebaseToken(async (token) => {
    if (token === 'cust-1') return { uid: 'cust-1', email: 'arjun@example.com' };
    if (token === 'cust-2') return { uid: 'cust-2', email: 'other@example.com' };
    if (token === 'admin-1') return { uid: 'admin-1', email: 'viveknamburi95@gmail.com', role: 'admin', admin: true };
    throw new Error('Unauthorized');
  });

  const app = createApp({
    verifyFirebaseToken: mockVerify,
    customerDeps: {
      updateCustomerProfileData: (uid, updates) => updateCustomerProfileData(uid, updates, db),
      toggleCustomerFavourite: (uid, designId) => toggleCustomerFavourite(uid, designId, db),
    },
    addressDeps: {
      listCustomerAddresses: (uid) => listCustomerAddresses(uid, db),
      createCustomerAddress: (uid, payload) => createCustomerAddress(uid, payload, db),
      updateCustomerAddress: (uid, id, payload) => updateCustomerAddress(uid, id, payload, db),
      deleteCustomerAddress: (uid, id) => deleteCustomerAddress(uid, id, db),
    },
    measurementDeps: {
      listCustomerMeasurements: (uid) => listCustomerMeasurements(uid, db),
      createCustomerMeasurement: (uid, payload, role) =>
        createCustomerMeasurement(uid, payload, role, db),
      updateCustomerMeasurement: (auth, id, payload) =>
        updateCustomerMeasurement(auth, id, payload, db),
      setCurrentCustomerMeasurement: (uid, id) => setCurrentCustomerMeasurement(uid, id, db),
    },
    uploadDeps: {
      storageProvider: {
        async uploadImage(buffer, opts) {
          return {
            url: `https://res.cloudinary.com/demo/image/upload/${opts.folder}/img.webp`,
            publicId: `${opts.folder}/img`,
            bytes: buffer.length,
            format: 'webp',
            provider: 'cloudinary',
          };
        },
      },
    },
  });

  const { baseUrl, close } = await startTestServer(app);
  try {
    // 1. Address create & cross-customer isolation
    const addrRes = await fetch(`${baseUrl}/api/addresses`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        label: 'Home',
        recipient: 'Arjun',
        line1: '12 MG Road',
        city: 'Bengaluru',
        pincode: '560001',
      }),
    });
    assert.equal(addrRes.status, 201);
    const addrJson = await addrRes.json();
    assert.equal(addrJson.data.address.isDefaultDelivery, true);

    const hijackAddr = await fetch(`${baseUrl}/api/addresses/addr-other`, {
      method: 'DELETE',
      headers: { Authorization: 'Bearer cust-1' },
    });
    assert.equal(hijackAddr.status, 403);

    // 2. Measurements create + switch current
    const m1 = await fetch(`${baseUrl}/api/measurements`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ unit: 'cm', chest: '100', waist: '84' }),
    });
    assert.equal(m1.status, 201);
    const m2 = await fetch(`${baseUrl}/api/measurements`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ unit: 'cm', chest: '98', waist: '82' }),
    });
    const m2Json = await m2.json();
    assert.equal(m2Json.data.measurements.length, 2);
    assert.equal(m2Json.data.measurements.filter((m) => m.isCurrent).length, 1);

    const oldId = m2Json.data.measurements.find((m) => !m.isCurrent).id;
    const switchRes = await fetch(`${baseUrl}/api/measurements/${oldId}/current`, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer cust-1' },
    });
    assert.equal(switchRes.status, 200);
    const switchJson = await switchRes.json();
    assert.equal(switchJson.data.measurements.find((m) => m.id === oldId).isCurrent, true);

    // 3. Favourites toggle
    const fav1 = await fetch(`${baseUrl}/api/customers/favourites/des-1/toggle`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1' },
    });
    assert.equal((await fav1.json()).data.favouriteDesignIds.includes('des-1'), true);

    // 4. Profile update
    const profRes = await fetch(`${baseUrl}/api/customers/profile`, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '+91 98450 11223' }),
    });
    assert.equal((await profRes.json()).data.profile.phone, '+91 98450 11223');

    // 5. Image upload validation & RBAC (customer blocked from uploading product media; valid avatar allowed)
    const formBad = new FormData();
    formBad.append('purpose', 'product');
    formBad.append('image', new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }), 'prod.png');
    const custCatalogUpload = await fetch(`${baseUrl}/api/uploads/image`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1' },
      body: formBad,
    });
    assert.equal(custCatalogUpload.status, 403);

    const formOk = new FormData();
    formOk.append('purpose', 'avatar');
    formOk.append('image', new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/webp' }), 'avatar.webp');
    const custAvatarUpload = await fetch(`${baseUrl}/api/uploads/image`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1' },
      body: formOk,
    });
    assert.equal(custAvatarUpload.status, 201);
    const upJson = await custAvatarUpload.json();
    assert.match(upJson.data.url, /shape\/customers\/cust-1\/avatar/);

    const formBadType = new FormData();
    formBadType.append('image', new Blob(['hello'], { type: 'text/plain' }), 'evil.txt');
    const badMime = await fetch(`${baseUrl}/api/uploads/image`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1' },
      body: formBadType,
    });
    assert.equal(badMime.status, 400);
  } finally {
    await close();
  }
});
