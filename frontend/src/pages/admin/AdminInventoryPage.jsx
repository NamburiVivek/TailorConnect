import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Download,
  Plus,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import {
  addStockMovement,
  createAdminInventoryItemApi,
  exportCsvRows,
  fetchAdminInventoryApi,
  getInventory,
  getStockMovements,
  recordInventoryMovementApi,
  saveInventory,
} from '../../services/adminService';

const INV_CATEGORIES = ['All', 'Fabrics', 'Accessories', 'Trims & Embellishments', 'Packaging', 'Tools & Others'];
const LOCATIONS = ['Main Studio Store', 'Cutting Floor', 'Bridal Embroidery Desk'];

export function AdminInventoryPage() {
  const { isFirebaseMode } = useAuth();
  const [items, setItems] = useState(() => (isFirebaseMode ? [] : getInventory()));
  const [movements, setMovements] = useState(() => (isFirebaseMode ? [] : getStockMovements()));
  const [invError, setInvError] = useState('');

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchAdminInventoryApi()
      .then((data) => {
        setItems(data.items || []);
        setMovements(data.movements || []);
      })
      .catch(() => {});
  }, [isFirebaseMode]);
  const [viewTab, setViewTab] = useState('stock'); // 'stock' | 'movements' | 'reports'
  const [category, setCategory] = useState('All');

  const [stockModal, setStockModal] = useState(null); // { mode: 'in' | 'out' | 'adjust' | 'transfer', item }
  const [deltaQty, setDeltaQty] = useState(5);
  const [referenceNote, setReferenceNote] = useState('');
  const [targetLocation, setTargetLocation] = useState(LOCATIONS[1]);
  const [invoiceFileName, setInvoiceFileName] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'Fabrics',
    unit: 'meters',
    quantity: 10,
    reorderLevel: 8,
    unitPrice: 1200,
    supplier: '',
  });

  const filtered = useMemo(
    () => items.filter((i) => category === 'All' || i.category === category),
    [items, category]
  );

  const totalValue = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  const lowStockItems = items.filter((i) => i.quantity <= i.reorderLevel);
  const lowStockCount = items.filter((i) => i.quantity > 0 && i.quantity <= i.reorderLevel).length;
  const outStockCount = items.filter((i) => i.quantity === 0).length;

  const getStatusBadge = (item) => {
    if (item.quantity === 0) return 'bg-status-cancelled text-status-cancelled-text';
    if (item.quantity <= item.reorderLevel) return 'bg-status-stitching text-status-stitching-text';
    return 'bg-status-completed text-status-completed-text';
  };

  const getStatusLabel = (item) => {
    if (item.quantity === 0) return 'Out of Stock';
    if (item.quantity <= item.reorderLevel) return 'Low Stock';
    return 'In Stock';
  };

  const openMovement = (mode, item) => {
    setDeltaQty(mode === 'adjust' ? item.quantity : mode === 'in' ? 5 : 2);
    setReferenceNote('');
    setInvoiceFileName('');
    setStockModal({ mode, item });
  };

  const handleStockUpdate = async (e) => {
    e.preventDefault();
    if (!stockModal) return;
    const { mode, item } = stockModal;
    const val = Math.max(0, Number(deltaQty) || 0);
    setInvError('');

    if (isFirebaseMode) {
      try {
        const res = await recordInventoryMovementApi(item.id, {
          mode,
          deltaQty: val,
          reference: `${referenceNote.trim()}${invoiceFileName ? ` (${invoiceFileName})` : ''}`,
          targetLocation,
        });
        setItems(items.map((row) => (row.id === item.id ? res.item : row)));
        setMovements([res.movement, ...movements]);
        setStockModal(null);
      } catch (err) {
        setInvError(err.message || 'Stock update failed.');
      }
      return;
    }

    let updatedQty = item.quantity;
    let qtyLabel = '';
    let modeLabel = '';
    let refText = referenceNote.trim();

    if (mode === 'in') {
      updatedQty = item.quantity + val;
      modeLabel = 'Stock In';
      qtyLabel = `+${val} ${item.unit}`;
      refText = `${refText || 'Supplier Restock'}${invoiceFileName ? ` (${invoiceFileName})` : ''}`;
    } else if (mode === 'out') {
      updatedQty = Math.max(0, item.quantity - val);
      modeLabel = 'Stock Out';
      qtyLabel = `-${val} ${item.unit}`;
      refText = refText || 'Order Material Issue';
    } else if (mode === 'adjust') {
      const diff = val - item.quantity;
      updatedQty = val;
      modeLabel = 'Stock Adjustment';
      qtyLabel = `${diff >= 0 ? '+' : ''}${diff} ${item.unit} (Audit -> ${val})`;
      refText = refText || 'Physical Stock Audit';
    } else {
      modeLabel = 'Stock Transfer';
      qtyLabel = `${val} ${item.unit}`;
      refText = `Moved to ${targetLocation}${refText ? ` • ${refText}` : ''}`;
    }

    const nextItems = items.map((row) =>
      row.id === item.id
        ? {
            ...row,
            quantity: updatedQty,
            location: mode === 'transfer' ? targetLocation : row.location || LOCATIONS[0],
          }
        : row
    );
    setItems(saveInventory(nextItems));

    const nextMoves = addStockMovement({
      itemId: item.id,
      itemName: item.name,
      mode: modeLabel,
      qtyChange: qtyLabel,
      reference: refText,
      date: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    });
    setMovements(nextMoves);
    setStockModal(null);
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    if (isFirebaseMode) {
      const created = await createAdminInventoryItemApi({
        ...newItem,
        quantity: Number(newItem.quantity) || 0,
        reorderLevel: Number(newItem.reorderLevel) || 0,
        unitPrice: Number(newItem.unitPrice) || 0,
        location: LOCATIONS[0],
      });
      setItems([created, ...items]);
      setAddOpen(false);
      setNewItem({
        name: '',
        category: 'Fabrics',
        unit: 'meters',
        quantity: 10,
        reorderLevel: 8,
        unitPrice: 1200,
        supplier: '',
      });
      return;
    }
    const created = {
      id: `INV-${Math.floor(100 + Math.random() * 899)}`,
      ...newItem,
      quantity: Number(newItem.quantity) || 0,
      reorderLevel: Number(newItem.reorderLevel) || 0,
      unitPrice: Number(newItem.unitPrice) || 0,
      location: LOCATIONS[0],
    };
    setItems(saveInventory([created, ...items]));
    setAddOpen(false);
    setNewItem({
      name: '',
      category: 'Fabrics',
      unit: 'meters',
      quantity: 10,
      reorderLevel: 8,
      unitPrice: 1200,
      supplier: '',
    });
  };

  const exportValuation = () => {
    exportCsvRows(
      'shape-inventory-valuation.csv',
      ['Item ID', 'Name', 'Category', 'Qty', 'Unit', 'Reorder Level', 'Unit Price', 'Stock Value'],
      items.map((i) => [
        i.id,
        i.name,
        i.category,
        i.quantity,
        i.unit,
        i.reorderLevel,
        i.unitPrice,
        i.quantity * i.unitPrice,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Stock &amp; Materials</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Inventory Management
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Track fabrics, trims, and tools with Stock In, Stock Out, Audits, Transfers, and Reports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={exportValuation}>
            <Download className="h-4 w-4 text-bronze" /> Export Valuation
          </Button>
          <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" /> Add Stock Item
          </Button>
        </div>
      </div>

      {/* Overview KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Total Items</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-navy">{items.length}</p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Stock Valuation</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-navy">
            ₹{totalValue.toLocaleString('en-IN')}
          </p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Low Stock</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-bronze">{lowStockCount}</p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Out of Stock</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-status-cancelled-text">
            {outStockCount}
          </p>
        </Card>
      </div>

      {/* View Switcher */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-sand bg-white p-2 shadow-sm">
        {[
          ['stock', 'Inventory Stock'],
          ['movements', `Stock Movement Log (${movements.length})`],
          ['reports', 'Quick Stock Reports'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setViewTab(key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              viewTab === key ? 'bg-navy text-gold-light' : 'text-navy/75 hover:bg-cream-light'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {viewTab === 'stock' ? (
        <>
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-sand bg-white p-3 shadow-sm">
            {INV_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                  category === cat ? 'bg-navy text-gold-light' : 'bg-cream-light text-navy/75'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Mobile Stock Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((item) => (
              <Card key={item.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-navy">{item.name}</p>
                    <p className="text-[11px] text-navy/60">
                      {item.category} • {item.supplier}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${getStatusBadge(
                      item
                    )}`}
                  >
                    {getStatusLabel(item)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-navy/80">
                  <span>
                    Qty: <strong>{item.quantity} {item.unit}</strong> (Min {item.reorderLevel})
                  </span>
                  <span className="font-semibold text-navy">
                    ₹{(item.quantity * item.unitPrice).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 border-t border-sand/60 pt-2.5">
                  <Button variant="outline" size="sm" onClick={() => openMovement('in', item)}>
                    In
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => openMovement('out', item)}>
                    Out
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => openMovement('adjust', item)}>
                    Adj
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => openMovement('transfer', item)}>
                    Move
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <Card padding="p-0" className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[860px] text-left text-xs">
              <thead className="border-b border-sand bg-cream-light text-[11px] uppercase tracking-wider text-navy/65">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Quantity</th>
                  <th className="px-4 py-3">Reorder</th>
                  <th className="px-4 py-3">Valuation</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Stock Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/60">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-cream-light/40">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-navy">{item.name}</p>
                      <p className="text-[11px] text-navy/55">
                        {item.id} • {item.supplier} • {item.location || LOCATIONS[0]}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-navy/75">{item.category}</td>
                    <td className="px-4 py-3.5 font-semibold text-navy">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="px-4 py-3.5 text-navy/70">
                      {item.reorderLevel} {item.unit}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-navy">
                      ₹{(item.quantity * item.unitPrice).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadge(
                          item
                        )}`}
                      >
                        {getStatusLabel(item)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1">
                        <Button variant="outline" size="sm" onClick={() => openMovement('in', item)}>
                          <ArrowDownLeft className="h-3.5 w-3.5 text-status-completed-text" /> In
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => openMovement('out', item)}>
                          <ArrowUpRight className="h-3.5 w-3.5 text-bronze" /> Out
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => openMovement('adjust', item)}>
                          <SlidersHorizontal className="h-3.5 w-3.5" /> Adjust
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => openMovement('transfer', item)}>
                          <ArrowLeftRight className="h-3.5 w-3.5" /> Transfer
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      ) : null}

      {viewTab === 'movements' ? (
        <Card padding="p-0" className="overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-xs">
            <thead className="border-b border-sand bg-cream-light text-[11px] uppercase tracking-wider text-navy/65">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Movement Type</th>
                <th className="px-4 py-3">Quantity Change</th>
                <th className="px-4 py-3">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/60">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3 text-navy/70">{m.date}</td>
                  <td className="px-4 py-3 font-semibold text-navy">{m.itemName}</td>
                  <td className="px-4 py-3 font-semibold text-bronze">{m.mode}</td>
                  <td className="px-4 py-3 font-mono font-semibold text-navy">{m.qtyChange}</td>
                  <td className="px-4 py-3 text-navy/75">{m.reference}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : null}

      {viewTab === 'reports' ? (
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-navy">Reorder Alert Report</h2>
            {lowStockItems.length === 0 ? (
              <p className="text-xs text-navy/65">All items are above reorder thresholds.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {lowStockItems.map((i) => (
                  <div
                    key={i.id}
                    className="flex items-center justify-between rounded-xl border border-sand bg-cream-light p-3"
                  >
                    <div>
                      <p className="font-semibold text-navy">{i.name}</p>
                      <p className="text-navy/60">Supplier: {i.supplier}</p>
                    </div>
                    <span className="font-semibold text-status-cancelled-text">
                      {i.quantity} / {i.reorderLevel} {i.unit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-navy">Valuation by Category</h2>
            <div className="space-y-2 text-xs">
              {INV_CATEGORIES.filter((c) => c !== 'All').map((cat) => {
                const catVal = items
                  .filter((i) => i.category === cat)
                  .reduce((s, i) => s + i.quantity * i.unitPrice, 0);
                return (
                  <div
                    key={cat}
                    className="flex items-center justify-between rounded-xl border border-sand/70 bg-cream-light/60 px-3.5 py-2.5"
                  >
                    <span className="font-medium text-navy">{cat}</span>
                    <span className="font-semibold text-bronze">
                      ₹{catVal.toLocaleString('en-IN')}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      ) : null}

      {/* Stock Movement Modal */}
      {stockModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">
                {stockModal.mode === 'in'
                  ? 'Stock In (Supplier)'
                  : stockModal.mode === 'out'
                    ? 'Stock Out (Order Usage)'
                    : stockModal.mode === 'adjust'
                      ? 'Adjust Stock (Audit)'
                      : 'Transfer Stock Location'}
              </h3>
              <button
                type="button"
                onClick={() => setStockModal(null)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleStockUpdate} className="mt-4 space-y-3.5">
              {invError ? (
                <div className="rounded-xl border border-[#E6B3B3] bg-status-cancelled p-2.5 text-xs font-medium text-status-cancelled-text">
                  {invError}
                </div>
              ) : null}
              <p className="text-xs font-semibold text-bronze">{stockModal.item.name}</p>
              <Input
                label={
                  stockModal.mode === 'adjust'
                    ? `New Exact Count (${stockModal.item.unit})`
                    : `Quantity (${stockModal.item.unit})`
                }
                type="number"
                min={0}
                value={deltaQty}
                onChange={(e) => setDeltaQty(e.target.value)}
                required
              />

              {stockModal.mode === 'transfer' ? (
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-navy/80">
                    Destination Workshop Area
                  </span>
                  <select
                    value={targetLocation}
                    onChange={(e) => setTargetLocation(e.target.value)}
                    className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs font-semibold text-navy"
                  >
                    {LOCATIONS.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}

              <Input
                label={
                  stockModal.mode === 'in'
                    ? 'Supplier Invoice #'
                    : stockModal.mode === 'out'
                      ? 'Linked Order ID'
                      : 'Reason / Reference Note'
                }
                placeholder={
                  stockModal.mode === 'in'
                    ? 'SUP-2026-44'
                    : stockModal.mode === 'out'
                      ? 'TS2026'
                      : 'Monthly physical audit'
                }
                value={referenceNote}
                onChange={(e) => setReferenceNote(e.target.value)}
              />

              {stockModal.mode === 'in' ? (
                <label className="block text-xs">
                  <span className="mb-1.5 block font-semibold text-navy/80">
                    Supplier Invoice File (Optional)
                  </span>
                  <input
                    type="file"
                    onChange={(e) => setInvoiceFileName(e.target.files?.[0]?.name || '')}
                    className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs text-navy"
                  />
                </label>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setStockModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Confirm Update
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Add Inventory Item */}
      {addOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">Add Inventory Item</h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddItem} className="mt-4 space-y-3.5">
              <Input
                label="Item Name"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-navy/80">Category</span>
                  <select
                    value={newItem.category}
                    onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs font-semibold text-navy"
                  >
                    {INV_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <Input
                  label="Unit"
                  value={newItem.unit}
                  onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <Input
                  label="Qty"
                  type="number"
                  value={newItem.quantity}
                  onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
                />
                <Input
                  label="Reorder"
                  type="number"
                  value={newItem.reorderLevel}
                  onChange={(e) => setNewItem({ ...newItem, reorderLevel: e.target.value })}
                />
                <Input
                  label="Unit Price"
                  type="number"
                  value={newItem.unitPrice}
                  onChange={(e) => setNewItem({ ...newItem, unitPrice: e.target.value })}
                />
              </div>
              <Input
                label="Supplier"
                value={newItem.supplier}
                onChange={(e) => setNewItem({ ...newItem, supplier: e.target.value })}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setAddOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Add Item
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
