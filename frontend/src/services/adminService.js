import {
  INITIAL_ADMIN_APPOINTMENTS,
  INITIAL_ADMIN_CUSTOMERS,
  INITIAL_ADMIN_NOTIFICATIONS,
  INITIAL_ADMIN_ORDERS,
  INITIAL_ADMIN_PAYMENTS,
  INITIAL_ADMIN_REVIEWS,
  INITIAL_INVENTORY,
  INITIAL_QUOTATIONS,
} from '../data/mockAdminData';
import { COLLECTIONS_CATALOG, DESIGN_GALLERY_ITEMS, FABRICS_CATALOG } from '../data/mockCatalog';

const KEYS = {
  orders: 'shape_admin_orders',
  customers: 'shape_admin_customers',
  appointments: 'shape_admin_appointments',
  inventory: 'shape_admin_inventory',
  quotations: 'shape_admin_quotations',
  payments: 'shape_admin_payments',
  reviews: 'shape_admin_reviews',
  notifications: 'shape_admin_notifications',
  products: 'shape_admin_products',
  fabrics: 'shape_admin_fabrics',
  settings: 'shape_admin_settings',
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

export function getAdminOrders() {
  return readStore(KEYS.orders, INITIAL_ADMIN_ORDERS);
}

export function saveAdminOrders(list) {
  return writeStore(KEYS.orders, list);
}

export function getAdminCustomers() {
  return readStore(KEYS.customers, INITIAL_ADMIN_CUSTOMERS);
}

export function saveAdminCustomers(list) {
  return writeStore(KEYS.customers, list);
}

export function getAdminAppointments() {
  return readStore(KEYS.appointments, INITIAL_ADMIN_APPOINTMENTS);
}

export function saveAdminAppointments(list) {
  return writeStore(KEYS.appointments, list);
}

export function getInventory() {
  return readStore(KEYS.inventory, INITIAL_INVENTORY);
}

export function saveInventory(list) {
  return writeStore(KEYS.inventory, list);
}

const DEFAULT_STOCK_MOVEMENTS = [
  {
    id: 'MOV-101',
    itemId: 'INV-001',
    itemName: 'Vitale Super 120s Navy Wool',
    mode: 'Stock Out',
    qtyChange: '-3.5 meters',
    reference: 'Order #TS2026',
    date: '06 Dec 2026',
  },
  {
    id: 'MOV-102',
    itemId: 'INV-002',
    itemName: 'Pure Katan Mulberry Silk (Crimson)',
    mode: 'Stock Out',
    qtyChange: '-5.5 meters',
    reference: 'Order #TS2027',
    date: '10 Dec 2026',
  },
  {
    id: 'MOV-103',
    itemId: 'INV-005',
    itemName: 'Breathable Garment Bags (SHAPE Monogram)',
    mode: 'Stock In',
    qtyChange: '+25 pcs',
    reference: 'Supplier Inv #AP-419',
    date: '12 Dec 2026',
  },
];

export function getStockMovements() {
  return readStore('shape_admin_stock_movements', DEFAULT_STOCK_MOVEMENTS);
}

export function addStockMovement(entry) {
  const next = [{ ...entry, id: `MOV-${Date.now()}` }, ...getStockMovements()];
  return writeStore('shape_admin_stock_movements', next);
}

export const DEFAULT_ADMIN_USERS = [
  {
    id: 'USR-OWNER',
    name: 'Master Tailor (Owner)',
    email: 'admin@shape-tailoring.example',
    role: 'Owner',
    permissions: ['Orders', 'Production', 'Appointments', 'Inventory', 'Payments', 'Settings'],
    active: true,
  },
  {
    id: 'USR-CUTTER',
    name: 'Ramesh Verma',
    email: 'ramesh.cutter@shape-tailoring.example',
    role: 'Master Cutter',
    permissions: ['Orders', 'Production', 'Inventory'],
    active: true,
  },
];

export function getAdminUsers() {
  return readStore('shape_admin_users', DEFAULT_ADMIN_USERS);
}

export function saveAdminUsers(list) {
  return writeStore('shape_admin_users', list);
}

export function getQuotations() {
  return readStore(KEYS.quotations, INITIAL_QUOTATIONS);
}

export function saveQuotations(list) {
  return writeStore(KEYS.quotations, list);
}

export function submitCustomerQuotationRequest({ customerName, garment, fabric, deliveryDate, basePrice, fabricRate }) {
  const created = {
    id: `QT-${Math.floor(510 + Math.random() * 480)}`,
    customerName: customerName || 'Customer',
    garment,
    fabric,
    deliveryDate: deliveryDate || 'Within 14 Days',
    status: 'Requests',
    items: [
      { label: 'Base Tailoring & Pattern', qty: 1, unitPrice: Number(basePrice) || 4000 },
      { label: `${fabric} (Est. 2.5m)`, qty: 2.5, unitPrice: Number(fabricRate) || 1400 },
    ],
    discount: 0,
    taxRate: 5,
    advancePercent: 50,
  };
  return saveQuotations([created, ...getQuotations()]);
}

export function getAdminPayments() {
  return readStore(KEYS.payments, INITIAL_ADMIN_PAYMENTS);
}

export function saveAdminPayments(list) {
  return writeStore(KEYS.payments, list);
}

export function getAdminReviews() {
  return readStore(KEYS.reviews, INITIAL_ADMIN_REVIEWS);
}

export function saveAdminReviews(list) {
  return writeStore(KEYS.reviews, list);
}

export function getAdminNotifications() {
  return readStore(KEYS.notifications, INITIAL_ADMIN_NOTIFICATIONS);
}

export function saveAdminNotifications(list) {
  return writeStore(KEYS.notifications, list);
}

export function getAdminProducts() {
  const defaultProducts = DESIGN_GALLERY_ITEMS.map((item, idx) => ({
    ...item,
    status: 'Active',
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'Custom'],
    linkedFabrics: [item.fabric],
    collectionName: COLLECTIONS_CATALOG[idx % COLLECTIONS_CATALOG.length].name,
  }));
  return readStore(KEYS.products, defaultProducts);
}

export function saveAdminProducts(list) {
  return writeStore(KEYS.products, list);
}

export function getAdminFabrics() {
  return readStore(KEYS.fabrics, FABRICS_CATALOG);
}

export function saveAdminFabrics(list) {
  return writeStore(KEYS.fabrics, list);
}

export const DEFAULT_SHOP_SETTINGS = {
  shopName: 'SHAPE',
  tagline: 'MADE TO MEASURE',
  email: 'hello@shape-tailoring.example',
  phone: '+91 98000 00000',
  address: 'Atelier 14, Savile Arcade, Bengaluru',
  workingDays: 'Monday – Saturday',
  workingHours: '10:30 AM – 8:00 PM',
  slotDuration: '30 mins',
  maxPerSlot: 2,
  cancellationPolicy: 'Free rescheduling up to 12 hours before fitting slot.',
  alterationPolicy: 'Complimentary trial-fitting adjustments on all bespoke orders.',
  showReviewsPublic: true,
  showFabricStockPublic: true,
  onlineAppointmentsEnabled: true,
  razorpayEnabled: true,
  resendEnabled: true,
  whatsappEnabled: true,
};

export function getShopSettings() {
  return readStore(KEYS.settings, DEFAULT_SHOP_SETTINGS);
}

export function saveShopSettings(settings) {
  return writeStore(KEYS.settings, settings);
}

export const DEFAULT_APPOINTMENT_AVAILABILITY = {
  workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  startTime: '10:30 AM',
  endTime: '08:00 PM',
  slotDurationMins: 30,
  breakWindow: '01:30 PM – 02:30 PM',
  maxPerSlot: 2,
  holidays: ['2026-12-25', '2027-01-01'],
};

export function getAppointmentAvailability() {
  return readStore('shape_admin_availability', DEFAULT_APPOINTMENT_AVAILABILITY);
}

export function saveAppointmentAvailability(data) {
  return writeStore('shape_admin_availability', data);
}

export function exportCsvRows(filename, headers, rows) {
  const csv = [
    headers.join(','),
    ...rows.map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
