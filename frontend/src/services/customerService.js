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
