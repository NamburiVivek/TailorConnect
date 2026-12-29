import { admin, getFirestoreDb } from '../config/firebaseAdmin.js';
import { ApiError } from '../utils/apiResponse.js';
import { formatOrderRecord } from './orderService.js';

export async function listAdminCustomers(dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const [usersSnap, ordersSnap] = await Promise.all([
    db.collection('users').get(),
    db.collection('orders').get(),
  ]);

  const orders = ordersSnap.docs.map(formatOrderRecord);
  return usersSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((u) => u.role !== 'admin')
    .map((u) => {
      const custOrders = orders.filter((o) => o.userId === u.id || o.customerId === u.id);
      const totalSpent = custOrders.reduce((s, o) => s + (Number(o.paidAmount) || 0), 0);
      return {
        id: u.id,
        name: u.name || 'Customer',
        email: u.email || '',
        phone: u.phone || '',
        segment: u.segment || (custOrders.length > 1 ? 'Repeat' : 'New'),
        active: u.active !== false,
        ordersCount: custOrders.length,
        totalSpent,
        joinedDate: u.joinedDate || 'Registered',
        preferences: u.stylePreferences?.fit || 'Custom',
        notes: u.internalNotes || '',
      };
    });
}

export async function createManualAdminCustomer(payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const id = `CUST-${Math.floor(110 + Math.random() * 8890)}`;
  const now = admin.firestore.FieldValue.serverTimestamp();
  const record = {
    id,
    uid: id,
    name: payload.name,
    email: payload.email,
    phone: payload.phone || '',
    role: 'customer',
    segment: payload.segment || 'New',
    active: true,
    joinedDate: new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    stylePreferences: { fit: payload.preferences || 'Regular Fit' },
    createdAt: now,
    updatedAt: now,
  };
  await db.collection('users').doc(id).set(record);
  return { ...record, ordersCount: 0, totalSpent: 0 };
}

export async function toggleAdminCustomerActive(customerId, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('users').doc(customerId);
  const snap = await ref.get();
  if (!snap.exists) {
    throw new ApiError(404, 'Customer not found.', 'CUSTOMER_NOT_FOUND');
  }
  const nextActive = snap.data().active === false;
  await ref.set(
    { active: nextActive, updatedAt: admin.firestore.FieldValue.serverTimestamp() },
    { merge: true }
  );
  return { id: customerId, active: nextActive };
}

export async function getAdminDashboardAndReports(dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const [ordersSnap, usersSnap, aptsSnap, paymentsSnap, invSnap] = await Promise.all([
    db.collection('orders').get(),
    db.collection('users').get(),
    db.collection('appointments').get(),
    db.collection('payments').get(),
    db.collection('inventory').get(),
  ]);

  const orders = ordersSnap.docs.map(formatOrderRecord);
  const customers = usersSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((u) => u.role !== 'admin');
  const appointments = aptsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const payments = paymentsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const inventory = invSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

  const todayIso = new Date().toISOString().slice(0, 10);
  const todayAppointments = appointments.filter(
    (a) => a.date === todayIso && a.status !== 'Cancelled'
  );
  const overdueOrders = orders.filter(
    (o) => o.adminStatus !== 'completed' && o.adminStatus !== 'cancelled' && /^\d{4}-\d{2}-\d{2}$/.test(o.dueDate) && o.dueDate <= todayIso
  );
  const lowStockItems = inventory.filter((i) => Number(i.quantity) <= Number(i.reorderLevel || 0));

  const collectedRevenue = payments
    .filter((p) => p.status === 'Successful' || p.status === 'Received')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const categoryMap = {};
  for (const o of orders) {
    categoryMap[o.category] = (categoryMap[o.category] || 0) + (Number(o.amount) || 0);
  }
  const categoryPerformance = Object.entries(categoryMap).map(([category, value]) => ({
    category,
    value,
  }));

  const avgOrderValue =
    orders.length > 0
      ? Math.round(orders.reduce((s, o) => s + (Number(o.amount) || 0), 0) / orders.length)
      : 0;

  return {
    todayIso,
    metrics: {
      totalOrders: orders.length,
      inProduction: orders.filter((o) =>
        ['cutting', 'stitching', 'finishing', 'quality_check'].includes(o.adminStatus)
      ).length,
      todayAppointmentsCount: todayAppointments.length,
      totalCustomers: customers.length,
      collectedRevenue,
      avgOrderValue,
      inventoryCount: inventory.length,
      lowStockCount: lowStockItems.length,
      overdueCount: overdueOrders.length,
    },
    todayAppointments,
    lowStockItems,
    overdueOrders,
    recentOrders: orders.slice(0, 6),
    categoryPerformance,
  };
}

export async function getShopSettingsRecord(dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('settings').doc('shop').get();
  return snap.exists ? snap.data() : null;
}

export async function saveShopSettingsRecord(payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const next = {
    ...payload,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };
  await db.collection('settings').doc('shop').set(next, { merge: true });
  return next;
}
