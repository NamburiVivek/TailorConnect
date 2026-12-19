import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Plus, X } from 'lucide-react';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { getInventory, saveInventory } from '../../services/adminService';

const INV_CATEGORIES = ['All', 'Fabrics', 'Accessories', 'Trims & Embellishments', 'Packaging', 'Tools & Others'];

export function AdminInventoryPage() {
  const [items, setItems] = useState(() => getInventory());
  const [category, setCategory] = useState('All');
  const [stockModal, setStockModal] = useState(null); // { mode: 'in' | 'out', item }
  const [deltaQty, setDeltaQty] = useState(5);
  const [referenceNote, setReferenceNote] = useState('');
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

  const handleStockUpdate = (e) => {
    e.preventDefault();
    if (!stockModal) return;
    const qtyChange = Math.max(1, Number(deltaQty) || 0);
    const next = items.map((item) => {
      if (item.id !== stockModal.item.id) return item;
      const updatedQty =
        stockModal.mode === 'in'
          ? item.quantity + qtyChange
          : Math.max(0, item.quantity - qtyChange);
      return { ...item, quantity: updatedQty };
    });
    setItems(saveInventory(next));
    setStockModal(null);
    setReferenceNote('');
  };

  const handleAddItem = (e) => {
    e.preventDefault();
    const created = {
      id: `INV-${Math.floor(100 + Math.random() * 899)}`,
      ...newItem,
      quantity: Number(newItem.quantity) || 0,
      reorderLevel: Number(newItem.reorderLevel) || 0,
      unitPrice: Number(newItem.unitPrice) || 0,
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Stock &amp; Materials</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Inventory Management
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Track fabric bolts, trims, packaging, and tools with Stock In / Stock Out controls.
          </p>
        </div>

        <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" /> Add Stock Item
        </Button>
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

      {/* Category Filter */}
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

      {/* Table */}
      <Card padding="p-0" className="overflow-x-auto">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="border-b border-sand bg-cream-light text-[11px] uppercase tracking-wider text-navy/65">
            <tr>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Quantity</th>
              <th className="px-4 py-3">Reorder Level</th>
              <th className="px-4 py-3">Valuation</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Stock Movement</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/60">
            {filtered.map((item) => (
              <tr key={item.id} className="hover:bg-cream-light/40">
                <td className="px-4 py-3.5">
                  <p className="font-semibold text-navy">{item.name}</p>
                  <p className="text-[11px] text-navy/55">
                    {item.id} • {item.supplier}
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
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getStatusBadge(item)}`}>
                    {getStatusLabel(item)}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-right">
                  <div className="inline-flex gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setDeltaQty(5);
                        setStockModal({ mode: 'in', item });
                      }}
                    >
                      <ArrowDownLeft className="h-3.5 w-3.5 text-status-completed-text" /> In
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setDeltaQty(2);
                        setStockModal({ mode: 'out', item });
                      }}
                    >
                      <ArrowUpRight className="h-3.5 w-3.5 text-bronze" /> Out
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Stock In / Out Modal */}
      {stockModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">
                {stockModal.mode === 'in' ? 'Stock In (Supplier)' : 'Stock Out (Order Usage)'}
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
              <p className="text-xs font-semibold text-bronze">{stockModal.item.name}</p>
              <Input
                label={`Quantity (${stockModal.item.unit})`}
                type="number"
                min={1}
                value={deltaQty}
                onChange={(e) => setDeltaQty(e.target.value)}
                required
              />
              <Input
                label={stockModal.mode === 'in' ? 'Supplier Invoice #' : 'Linked Order ID'}
                placeholder={stockModal.mode === 'in' ? 'SUP-2026-44' : 'TS2026'}
                value={referenceNote}
                onChange={(e) => setReferenceNote(e.target.value)}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setStockModal(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Update Stock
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
