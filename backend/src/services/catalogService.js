import { admin, getFirestoreDb } from '../config/firebaseAdmin.js';
import { ApiError } from '../utils/apiResponse.js';

export const DEFAULT_TAILORING_SERVICES = [
  {
    id: 'srv-custom',
    title: 'New Custom Outfit',
    duration: '45 min consultation',
    startingPrice: 'From ₹2,800',
    summary:
      'End-to-end bespoke tailoring from fabric selection and individual pattern drafting to trial fitting.',
    includes: [
      'Personal style & silhouette consultation',
      '22-point body measurement profile',
      'Fabric, lining, collar/neckline & button customisation',
      'Complimentary trial fitting adjustments',
    ],
  },
  {
    id: 'srv-fitting',
    title: 'Measurement & Fitting Session',
    duration: '20 min studio visit',
    startingPrice: 'Complimentary with order',
    summary:
      'Update your saved measurement profile or check a garment mid-stitching during an in-person trial fitting.',
    includes: [
      'Full posture & shoulder slope calibration',
      'Versioned history with "Current" badge in your portal',
      'Pinning & balance review with our master fitter',
    ],
  },
  {
    id: 'srv-alteration',
    title: 'Alteration & Modification',
    duration: '3–5 days turnaround',
    startingPrice: 'From ₹650',
    summary:
      'Precision resizing, sleeve/hem adjustments, blouse dart refinement, or restyling of cherished garments.',
    includes: [
      'Jacket waist suppression & sleeve pitch adjustment',
      'Lehenga waist & length re-balancing',
      'Original seam integrity & colour-matched thread',
    ],
  },
  {
    id: 'srv-bridal',
    title: 'Wedding & Trousseau Styling',
    duration: '60 min private session',
    startingPrice: 'Custom quotation',
    summary:
      'Coordinated attire for grooms, brides, and family ensembles across haldi, sangeet, wedding, and reception.',
    includes: [
      'Coordinated fabric & embroidery palette across outfits',
      'Priority production calendar tracking',
      'Dedicated trial milestones for every family member',
    ],
  },
];

export async function listPublicCategories(dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('categories').get();
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((c) => c.active !== false);
}

export async function listAllCategories(dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('categories').get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function createCategory(payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const ref = payload.id
    ? db.collection('categories').doc(payload.id)
    : db.collection('categories').doc();
  const doc = { ...payload, id: ref.id, createdAt: now, updatedAt: now };
  await ref.set(doc, { merge: true });
  return doc;
}

export async function updateCategory(id, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('categories').doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError(404, 'Category not found.', 'CATEGORY_NOT_FOUND');
  await ref.set({ ...payload, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
  return { id, ...snap.data(), ...payload };
}

export async function listPublicProducts(filters = {}, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('products').where('status', '==', 'Active').get();
  let items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  if (filters.category) {
    items = items.filter((i) => i.category === filters.category);
  }
  if (filters.audience) {
    items = items.filter((i) => i.audience === filters.audience);
  }
  return items;
}

export async function listAllProducts(dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('products').get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function createProduct(payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const ref = db.collection('products').doc();
  const doc = {
    ...payload,
    id: ref.id,
    fabric: payload.linkedFabrics?.[0] || payload.fabric || '',
    createdAt: now,
    updatedAt: now,
  };
  await ref.set(doc);
  return doc;
}

export async function updateProduct(id, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('products').doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError(404, 'Product not found.', 'PRODUCT_NOT_FOUND');
  const next = {
    ...payload,
    ...(payload.linkedFabrics?.length ? { fabric: payload.linkedFabrics[0] } : {}),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };
  await ref.set(next, { merge: true });
  return { id, ...snap.data(), ...next };
}

export async function duplicateProduct(id, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const sourceSnap = await db.collection('products').doc(id).get();
  if (!sourceSnap.exists) throw new ApiError(404, 'Product not found.', 'PRODUCT_NOT_FOUND');
  const source = sourceSnap.data();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const ref = db.collection('products').doc();
  const copy = {
    ...source,
    id: ref.id,
    title: `${source.title} (Copy)`,
    status: 'Draft',
    createdAt: now,
    updatedAt: now,
  };
  await ref.set(copy);
  return copy;
}

export async function listPublicFabrics(dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('fabrics').get();
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((f) => f.active !== false);
}

export async function listAllFabrics(dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('fabrics').get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function createFabric(payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const ref = db.collection('fabrics').doc();
  const doc = { ...payload, id: ref.id, active: true, createdAt: now, updatedAt: now };
  await ref.set(doc);
  return doc;
}

export async function updateFabric(id, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const ref = db.collection('fabrics').doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new ApiError(404, 'Fabric not found.', 'FABRIC_NOT_FOUND');
  await ref.set({ ...payload, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
  return { id, ...snap.data(), ...payload };
}

export async function createPublicEnquiry(payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const ref = db.collection('enquiries').doc();
  const record = {
    id: ref.id,
    name: payload.name,
    email: payload.email,
    phone: payload.phone || '',
    message: payload.message,
    status: 'New',
    createdAt: now,
    updatedAt: now,
  };
  await ref.set(record);
  return record;
}

export async function listEnquiries(dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const snap = await db.collection('enquiries').get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
