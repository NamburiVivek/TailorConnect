import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../src/app.js';
import { createVerifyFirebaseToken } from '../src/middleware/auth.js';
import {
  createAppointmentRecord,
  getAvailabilityConfig,
  getAvailableSlotsForDate,
  listAppointmentsForCaller,
  saveAvailabilityConfig,
  updateAppointmentRecord,
} from '../src/services/appointmentService.js';

async function startTestServer(app) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

function createAppointmentMemoryDb() {
  const collections = {
    users: new Map(),
    appointments: new Map(),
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
    };
  }

  function makeQuery(col, field, value) {
    return {
      async get() {
        const docs = Array.from(ensure(col).entries())
          .filter(([, data]) => data[field] === value)
          .map(([id, data]) => ({ id, data: () => data }));
        return { empty: docs.length === 0, docs };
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
        where: (field, _op, value) => makeQuery(col, field, value),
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

test('Module 6: Appointment slot availability, holiday blocks, double-booking prevention & RBAC', async () => {
  const db = createAppointmentMemoryDb();
  await db.collection('users').doc('cust-1').set({ uid: 'cust-1', name: 'Arjun' });
  await db.collection('users').doc('cust-2').set({ uid: 'cust-2', name: 'Priya' });

  const mockVerify = createVerifyFirebaseToken(async (token) => {
    if (token === 'cust-1') return { uid: 'cust-1', email: 'arjun@example.com' };
    if (token === 'cust-2') return { uid: 'cust-2', email: 'priya@example.com' };
    if (token === 'admin-1') return { uid: 'admin-1', email: 'viveknamburi95@gmail.com', role: 'admin', admin: true };
    throw new Error('Unauthorized');
  });

  const app = createApp({
    verifyFirebaseToken: mockVerify,
    appointmentDeps: {
      getAvailabilityConfig: () => getAvailabilityConfig(db),
      saveAvailabilityConfig: (p) => saveAvailabilityConfig(p, db),
      getAvailableSlotsForDate: (d) => getAvailableSlotsForDate(d, db),
      listAppointmentsForCaller: (auth) => listAppointmentsForCaller(auth, db),
      createAppointmentRecord: (auth, p) => createAppointmentRecord(auth, p, db),
      updateAppointmentRecord: (auth, id, p) => updateAppointmentRecord(auth, id, p, db),
    },
  });

  const { baseUrl, close } = await startTestServer(app);
  try {
    // 1. Admin sets maxPerSlot=1 and holiday 2027-01-01
    const availRes = await fetch(`${baseUrl}/api/admin/appointments/availability`, {
      method: 'PUT',
      headers: { Authorization: 'Bearer admin-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        startTime: '10:30 AM',
        endTime: '08:00 PM',
        slotDurationMins: 30,
        breakWindow: '01:30 PM – 02:30 PM',
        maxPerSlot: 1,
        holidays: ['2027-01-01'],
      }),
    });
    assert.equal(availRes.status, 200);

    // 2. Booking on holiday fails -> 400 STUDIO_HOLIDAY
    const holidayRes = await fetch(`${baseUrl}/api/appointments`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'New Custom Outfit',
        date: '2027-01-01',
        time: '10:30 AM',
      }),
    });
    assert.equal(holidayRes.status, 400);

    // 3. Booking on Tuesday 2026-12-29 succeeds -> 201 Pending Confirmation
    const book1 = await fetch(`${baseUrl}/api/appointments`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'Measurement & Fitting',
        date: '2026-12-29',
        time: '11:30 AM',
      }),
    });
    assert.equal(book1.status, 201);
    const aptId = (await book1.json()).data.appointment.id;

    // 4. Second booking on same slot when maxPerSlot=1 fails -> 409 SLOT_CONFLICT
    const bookConflict = await fetch(`${baseUrl}/api/appointments`, {
      method: 'POST',
      headers: { Authorization: 'Bearer cust-2', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'Style Consultation',
        date: '2026-12-29',
        time: '11:30 AM',
      }),
    });
    assert.equal(bookConflict.status, 409);

    // 5. Slot check shows 11:30 AM unavailable
    const slotsRes = await (await fetch(`${baseUrl}/api/appointments/slots?date=2026-12-29`)).json();
    assert.equal(slotsRes.data.slots.find((s) => s.time === '11:30 AM').available, false);

    // 6. Customer 2 blocked from cancelling Customer 1 appointment -> 403
    const hijack = await fetch(`${baseUrl}/api/appointments/${aptId}`, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer cust-2', 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Cancelled' }),
    });
    assert.equal(hijack.status, 403);

    // 7. Customer 1 blocked from marking Confirmed -> 403; Admin confirms -> 200
    const custConfirm = await fetch(`${baseUrl}/api/appointments/${aptId}`, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer cust-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Confirmed' }),
    });
    assert.equal(custConfirm.status, 403);

    const adminConfirm = await fetch(`${baseUrl}/api/admin/appointments/${aptId}`, {
      method: 'PATCH',
      headers: { Authorization: 'Bearer admin-1', 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'Confirmed' }),
    });
    assert.equal(adminConfirm.status, 200);
    assert.equal((await adminConfirm.json()).data.appointment.status, 'Confirmed');
  } finally {
    await close();
  }
});
