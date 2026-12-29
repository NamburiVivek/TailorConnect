import { admin, getFirestoreDb } from '../config/firebaseAdmin.js';
import { ApiError } from '../utils/apiResponse.js';

function nowDisplayDate() {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export async function listInventoryAndMovements(dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const [invSnap, movSnap] = await Promise.all([
    db.collection('inventory').get(),
    db.collection('stock_movements').get(),
  ]);
  return {
    items: invSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    movements: movSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
  };
}

export async function createInventoryItem(payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const id = `INV-${Math.floor(100 + Math.random() * 899)}`;
  const now = admin.firestore.FieldValue.serverTimestamp();
  const record = {
    id,
    ...payload,
    createdAt: now,
    updatedAt: now,
  };
  await db.collection('inventory').doc(id).set(record);
  return record;
}

export async function recordInventoryMovement(itemId, payload, dbOverride = null) {
  const db = dbOverride || getFirestoreDb();
  const itemRef = db.collection('inventory').doc(itemId);
  const val = Number(payload.deltaQty) || 0;

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(itemRef);
    if (!snap.exists) {
      throw new ApiError(404, 'Inventory item not found.', 'INVENTORY_NOT_FOUND');
    }

    const item = { id: snap.id, ...snap.data() };
    let updatedQty = Number(item.quantity) || 0;
    let modeLabel = '';
    let qtyLabel = '';
    let refText = payload.reference || '';
    let nextLocation = item.location || 'Main Studio Store';

    if (payload.mode === 'in') {
      updatedQty = item.quantity + val;
      modeLabel = 'Stock In';
      qtyLabel = `+${val} ${item.unit}`;
      refText = refText || 'Supplier Restock';
    } else if (payload.mode === 'out') {
      if (item.quantity - val < 0) {
        throw new ApiError(
          400,
          `Insufficient stock for ${item.name} (available: ${item.quantity} ${item.unit}). Use Stock Audit if correcting discrepancies.`,
          'INSUFFICIENT_STOCK'
        );
      }
      updatedQty = item.quantity - val;
      modeLabel = 'Stock Out';
      qtyLabel = `-${val} ${item.unit}`;
      refText = refText || 'Order Material Issue';
    } else if (payload.mode === 'adjust') {
      const diff = val - item.quantity;
      updatedQty = val;
      modeLabel = 'Stock Adjustment';
      qtyLabel = `${diff >= 0 ? '+' : ''}${diff} ${item.unit} (Audit -> ${val})`;
      refText = refText || 'Physical Stock Audit';
    } else {
      modeLabel = 'Stock Transfer';
      qtyLabel = `${val} ${item.unit}`;
      nextLocation = payload.targetLocation || 'Cutting Floor';
      refText = `Moved to ${nextLocation}${refText ? ` • ${refText}` : ''}`;
    }

    const now = admin.firestore.FieldValue.serverTimestamp();
    const movId = `MOV-${Date.now()}-${Math.floor(10 + Math.random() * 89)}`;
    const movement = {
      id: movId,
      itemId: item.id,
      itemName: item.name,
      mode: modeLabel,
      qtyChange: qtyLabel,
      reference: refText,
      date: nowDisplayDate(),
      createdAt: now,
    };

    const updatedItem = {
      ...item,
      quantity: updatedQty,
      location: nextLocation,
      updatedAt: now,
    };

    tx.set(itemRef, updatedItem, { merge: true });
    tx.set(db.collection('stock_movements').doc(movId), movement);

    return { item: updatedItem, movement };
  });
}
