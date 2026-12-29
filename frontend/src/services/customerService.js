import { firebaseAuth, isFirebaseConfigured } from '../firebase/config';
import { API_BASE_URL, apiRequest } from './apiClient';
import {
  INITIAL_ADDRESSES,
  INITIAL_APPOINTMENTS,
  INITIAL_MEASUREMENT_HISTORY,
  INITIAL_ORDERS,
  INITIAL_SAVED_METHODS,
  INITIAL_TRANSACTIONS,
} from '../data/mockCustomerData';

const KEYS = {
  measurements: 'shape_customer_measurements',
  orders: 'shape_customer_orders',
  appointments: 'shape_customer_appointments',
  transactions: 'shape_customer_transactions',
  paymentMethods: 'shape_customer_payment_methods',
  addresses: 'shape_customer_addresses',
  notifications: 'shape_customer_notifications',
};

function readStore(key, fallback) {
  if (isFirebaseConfigured) return Array.isArray(fallback) ? [] : fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  return value;
}

export function getMeasurementHistory() {
  return readStore(KEYS.measurements, INITIAL_MEASUREMENT_HISTORY);
}

export function saveMeasurementEntry(entry, editId = null) {
  const list = getMeasurementHistory();
  if (editId) {
    const updated = list.map((m) => (m.id === editId ? { ...m, ...entry } : m));
    return writeStore(KEYS.measurements, updated);
  }
  const next = [
    {
      ...entry,
      id: `meas-${Date.now()}`,
      date: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      isCurrent: true,
    },
    ...list.map((m) => ({ ...m, isCurrent: false })),
  ];
  return writeStore(KEYS.measurements, next);
}

export function setCurrentMeasurement(id) {
  const list = getMeasurementHistory().map((m) => ({
    ...m,
    isCurrent: m.id === id,
  }));
  return writeStore(KEYS.measurements, list);
}

export function getCustomerOrders() {
  return readStore(KEYS.orders, INITIAL_ORDERS);
}

export function createCustomerOrder(newOrder) {
  const list = getCustomerOrders();
  const created = {
    id: `TS${Math.floor(2030 + Math.random() * 900)}`,
    date: new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    dueDate: 'Within 14 Days',
    paidAmount: 0,
    adminStatus: 'pending',
    timeline: [
      {
        stage: 'Order Submitted',
        time: 'Just now',
        note: 'Submitted for tailor review and final price confirmation.',
      },
    ],
    messages: [],
    swatch: 'from-[#071D2E] via-[#10324B] to-[#00131E]',
    ...newOrder,
  };
  writeStore(KEYS.orders, [created, ...list]);
  return created;
}

export function addOrderAlterationOrMessage(orderId, payload) {
  const list = getCustomerOrders().map((order) => {
    if (order.id !== orderId) return order;
    const nextMessages = [
      ...order.messages,
      {
        sender: 'Customer',
        text: payload.text,
        time: 'Just now',
      },
    ];
    const nextTimeline = payload.isAlteration
      ? [
          ...order.timeline,
          {
            stage: 'Alteration Requested',
            time: 'Just now',
            note: payload.text,
          },
        ]
      : order.timeline;
    return { ...order, messages: nextMessages, timeline: nextTimeline };
  });
  return writeStore(KEYS.orders, list);
}

export function getAppointments() {
  return readStore(KEYS.appointments, INITIAL_APPOINTMENTS);
}

export function createAppointment(booking) {
  const list = getAppointments();
  const next = [
    {
      ...booking,
      id: `APT-${Math.floor(500 + Math.random() * 499)}`,
      studio: 'Atelier 14, Savile Arcade, Bengaluru',
      status: 'Upcoming',
    },
    ...list,
  ];
  return writeStore(KEYS.appointments, next);
}

export function updateAppointmentStatus(id, updates) {
  const list = getAppointments().map((apt) =>
    apt.id === id ? { ...apt, ...updates } : apt
  );
  return writeStore(KEYS.appointments, list);
}

export function getTransactions() {
  return readStore(KEYS.transactions, INITIAL_TRANSACTIONS);
}

export function recordCustomerPayment({ orderId, amount, method, description, discount = 0 }) {
  const txn = {
    id: `TXN-${Math.floor(10000 + Math.random() * 89999)}`,
    invoiceId: `INV-2026-${Math.floor(100 + Math.random() * 899)}`,
    orderId,
    date: new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    time: new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    description,
    garmentCost: amount,
    fabricCost: 0,
    stitchingCost: 0,
    discount,
    tax: 0,
    amount,
    method,
    status: 'Successful',
  };

  const nextTxns = writeStore(KEYS.transactions, [txn, ...getTransactions()]);

  // Update paidAmount on matching order (capped so it never exceeds price)
  const orders = getCustomerOrders().map((order) => {
    if (order.id !== orderId) return order;
    return {
      ...order,
      paidAmount: Math.min(order.price, order.paidAmount + amount + discount),
    };
  });
  writeStore(KEYS.orders, orders);

  return { txn, nextTxns };
}

export function getSavedPaymentMethods() {
  return readStore(KEYS.paymentMethods, INITIAL_SAVED_METHODS);
}

export function savePaymentMethods(list) {
  return writeStore(KEYS.paymentMethods, list);
}

export function getAddresses() {
  return readStore(KEYS.addresses, INITIAL_ADDRESSES);
}

export function saveAddresses(list) {
  return writeStore(KEYS.addresses, list);
}

export const DEFAULT_NOTIFICATION_PREFS = {
  orderUpdates: true,
  appointmentReminders: true,
  paymentConfirmations: true,
  offersAndLaunches: false,
  tailoringTips: true,
  channels: {
    email: true,
    browserPush: true,
    mobilePush: false,
  },
  dndEnabled: false,
  dndStart: '22:00',
  dndEnd: '08:00',
};

export function getNotificationPrefs() {
  return readStore(KEYS.notifications, DEFAULT_NOTIFICATION_PREFS);
}

export function saveNotificationPrefs(prefs) {
  return writeStore(KEYS.notifications, prefs);
}

// ---------------------------------------------------------------------------
// Backend REST API helpers (active when Firebase Auth / Express API is configured)
// ---------------------------------------------------------------------------

export async function fetchCustomerProfile() {
  const res = await apiRequest('/customers/profile');
  return res.data?.profile || null;
}

export async function updateCustomerProfileApi(updates) {
  const res = await apiRequest('/customers/profile', {
    method: 'PATCH',
    body: updates,
  });
  return res.data?.profile || null;
}

export async function exportCustomerDataApi() {
  const res = await apiRequest('/customers/export');
  return res.data;
}

export async function requestCustomerDeletionApi() {
  const res = await apiRequest('/customers/delete-request', { method: 'POST' });
  return res.data;
}

export async function fetchMeasurementHistory() {
  if (!isFirebaseConfigured) return getMeasurementHistory();
  const res = await apiRequest('/measurements');
  return res.data?.measurements || [];
}

export async function createMeasurementApi(entry) {
  const res = await apiRequest('/measurements', {
    method: 'POST',
    body: entry,
  });
  return res.data?.measurements || [];
}

export async function updateMeasurementApi(id, entry) {
  const res = await apiRequest(`/measurements/${id}`, {
    method: 'PATCH',
    body: entry,
  });
  return res.data?.measurements || [];
}

export async function setCurrentMeasurementApi(id) {
  const res = await apiRequest(`/measurements/${id}/current`, {
    method: 'PATCH',
  });
  return res.data?.measurements || [];
}

export async function fetchAddresses() {
  if (!isFirebaseConfigured) return getAddresses();
  const res = await apiRequest('/addresses');
  return res.data?.addresses || [];
}

export async function createAddressApi(addr) {
  const res = await apiRequest('/addresses', {
    method: 'POST',
    body: addr,
  });
  return res.data?.address;
}

export async function updateAddressApi(id, updates) {
  const res = await apiRequest(`/addresses/${id}`, {
    method: 'PATCH',
    body: updates,
  });
  return res.data?.address;
}

export async function deleteAddressApi(id) {
  const res = await apiRequest(`/addresses/${id}`, {
    method: 'DELETE',
  });
  return res.data;
}

export async function uploadImageApi(file, purpose = 'reference') {
  const formData = new FormData();
  formData.append('image', file);
  formData.append('purpose', purpose);
  const res = await apiRequest('/uploads/image', {
    method: 'POST',
    body: formData,
    isFormData: true,
  });
  return res.data;
}

// ---------------------------------------------------------------------------
// Module 5 Backend Orders & Quotations API helpers
// ---------------------------------------------------------------------------

export async function fetchCustomerOrders() {
  if (!isFirebaseConfigured) return getCustomerOrders();
  const res = await apiRequest('/orders');
  return res.data?.orders || [];
}

export async function fetchCustomerOrderById(orderId) {
  if (!isFirebaseConfigured) {
    return getCustomerOrders().find((o) => o.id === orderId) || null;
  }
  const res = await apiRequest(`/orders/${encodeURIComponent(orderId)}`);
  return res.data?.order || null;
}

export async function createCustomerOrderApi(payload) {
  const res = await apiRequest('/orders', {
    method: 'POST',
    body: payload,
  });
  return res.data?.order;
}

export async function addOrderMessageApi(orderId, payload) {
  const res = await apiRequest(`/orders/${encodeURIComponent(orderId)}/messages`, {
    method: 'POST',
    body: payload,
  });
  return res.data?.order;
}

export async function fetchCustomerQuotationsApi() {
  if (!isFirebaseConfigured) return [];
  const res = await apiRequest('/quotations');
  return res.data?.quotations || [];
}

export async function requestQuotationApi(payload) {
  const res = await apiRequest('/quotations/request', {
    method: 'POST',
    body: payload,
  });
  return res.data?.quotation;
}

export async function respondQuotationApi(quotationId, payload) {
  const res = await apiRequest(`/quotations/${encodeURIComponent(quotationId)}/respond`, {
    method: 'POST',
    body: payload,
  });
  return res.data?.quotation;
}

// ---------------------------------------------------------------------------
// Module 6 Backend Appointments & Slot Availability API helpers
// ---------------------------------------------------------------------------

export async function fetchAppointmentsApi() {
  if (!isFirebaseConfigured) return getAppointments();
  const res = await apiRequest('/appointments');
  return res.data?.appointments || [];
}

export async function fetchAvailabilityRulesApi() {
  if (!isFirebaseConfigured) return null;
  const res = await apiRequest('/appointments/availability');
  return res.data?.availability || null;
}

export async function fetchAvailableSlotsApi(dateIso) {
  if (!isFirebaseConfigured) return null;
  const res = await apiRequest(`/appointments/slots?date=${encodeURIComponent(dateIso)}`);
  return res.data;
}

export async function createAppointmentApi(payload) {
  const res = await apiRequest('/appointments', {
    method: 'POST',
    body: payload,
  });
  return res.data?.appointment;
}

export async function updateAppointmentApi(id, updates) {
  const res = await apiRequest(`/appointments/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: updates,
  });
  return res.data?.appointment;
}

// ---------------------------------------------------------------------------
// Module 7 Backend Payments, Razorpay & Invoices API helpers
// ---------------------------------------------------------------------------

export async function fetchPaymentsApi() {
  if (!isFirebaseConfigured) return getTransactions();
  const res = await apiRequest('/payments');
  return res.data?.transactions || [];
}

export async function validateCouponApi(code, baseAmount) {
  const res = await apiRequest('/payments/validate-coupon', {
    method: 'POST',
    body: { code, baseAmount },
  });
  return res.data;
}

export async function createPaymentOrderApi(payload) {
  const res = await apiRequest('/payments/create-order', {
    method: 'POST',
    body: payload,
  });
  return res.data;
}

export async function verifyPaymentApi(payload) {
  const res = await apiRequest('/payments/verify', {
    method: 'POST',
    body: payload,
  });
  return res.data;
}

export async function markPaymentFailedApi(paymentRecordId, reason) {
  const res = await apiRequest('/payments/mark-failed', {
    method: 'POST',
    body: { paymentRecordId, reason },
  });
  return res.data?.payment;
}

export async function downloadInvoicePdfApi(paymentOrInvoiceId) {
  const token = firebaseAuth?.currentUser ? await firebaseAuth.currentUser.getIdToken() : '';
  const response = await fetch(
    `${API_BASE_URL}/payments/${encodeURIComponent(paymentOrInvoiceId)}/invoice-pdf`,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  );
  if (!response.ok) {
    throw new Error('Could not download PDF invoice.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SHAPE-${paymentOrInvoiceId}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function fetchSavedMethodsApi() {
  if (!isFirebaseConfigured) return getSavedPaymentMethods();
  const res = await apiRequest('/payments/methods');
  return res.data?.methods || [];
}

export async function addSavedMethodApi(payload) {
  const res = await apiRequest('/payments/methods', {
    method: 'POST',
    body: payload,
  });
  return res.data?.methods || [];
}

export async function setDefaultMethodApi(id) {
  const res = await apiRequest(`/payments/methods/${encodeURIComponent(id)}/default`, {
    method: 'PATCH',
  });
  return res.data?.methods || [];
}

export async function deleteSavedMethodApi(id) {
  const res = await apiRequest(`/payments/methods/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return res.data?.methods || [];
}
