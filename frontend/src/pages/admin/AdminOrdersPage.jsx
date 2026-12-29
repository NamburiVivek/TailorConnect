import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  Plus,
  Printer,
  Search,
  X,
} from 'lucide-react';
import { Button, Card, Eyebrow, Input, StatusChip } from '../../components/ui';
import { ADMIN_ORDER_STATUSES, GARMENT_CATEGORIES } from '../../constants/tailoring';
import { useAuth } from '../../context/AuthContext';
import {
  bulkAdvanceAdminOrdersApi,
  createAdminOrderApi,
  exportCsvRows,
  fetchAdminOrdersApi,
  getAdminCustomers,
  getAdminOrders,
  saveAdminOrders,
  updateAdminOrderApi,
} from '../../services/adminService';

const ORDER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'in_production', label: 'In Production' },
  { key: 'quality_check', label: 'Quality Check' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

const PIPELINE_STEPS = ['pending', 'cutting', 'stitching', 'finishing', 'quality_check', 'completed'];

export function AdminOrdersPage() {
  const { isFirebaseMode } = useAuth();
  const [orders, setOrders] = useState(() => (isFirebaseMode ? [] : getAdminOrders()));
  const customers = useMemo(() => getAdminCustomers(), []);

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchAdminOrdersApi().then(setOrders).catch(() => {});
  }, [isFirebaseMode]);

  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [activeOrder, setActiveOrder] = useState(null);
  const [agreedPriceInput, setAgreedPriceInput] = useState('');
  const [drawerTab, setDrawerTab] = useState('Overview');
  const [createOpen, setCreateOpen] = useState(false);

  const [newOrder, setNewOrder] = useState({
    customerName: '',
    garment: '',
    category: GARMENT_CATEGORIES[0].name,
    fabric: 'Super 120s Wool',
    amount: 12500,
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    isWalkIn: true,
    internalNotes: '',
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      const matchTab =
        tab === 'all' ||
        (tab === 'in_production' && ['cutting', 'stitching', 'finishing'].includes(o.status)) ||
        o.status === tab;

      const matchQuery =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.garment.toLowerCase().includes(q) ||
        o.category.toLowerCase().includes(q);

      return matchTab && matchQuery;
    });
  }, [orders, tab, query]);

  const updateOrderStatus = async (id, status) => {
    if (isFirebaseMode) {
      const updated = await updateAdminOrderApi(id, { status });
      setOrders(orders.map((o) => (o.id === id ? updated : o)));
      if (activeOrder?.id === id) setActiveOrder(updated);
      return;
    }
    const next = orders.map((o) => (o.id === id ? { ...o, status } : o));
    setOrders(saveAdminOrders(next));
    if (activeOrder?.id === id) setActiveOrder({ ...activeOrder, status });
  };

  const handleConfirmOrderAndRequestPayment = async (e) => {
    e?.preventDefault?.();
    if (!activeOrder) return;
    const agreedTotal = Math.max(
      0,
      Number(agreedPriceInput || activeOrder.agreedTotal || activeOrder.amount) || 0
    );
    if (isFirebaseMode) {
      const updated = await updateAdminOrderApi(activeOrder.id, {
        agreedTotal,
        confirmOrder: true,
      });
      setOrders(orders.map((o) => (o.id === activeOrder.id ? updated : o)));
      setActiveOrder(updated);
      return;
    }
    const next = orders.map((o) =>
      o.id === activeOrder.id
        ? {
            ...o,
            amount: agreedTotal,
            price: agreedTotal,
            negotiationStatus: 'Awaiting Payment',
          }
        : o
    );
    setOrders(saveAdminOrders(next));
    setActiveOrder({
      ...activeOrder,
      amount: agreedTotal,
      price: agreedTotal,
      negotiationStatus: 'Awaiting Payment',
    });
  };

  const handleUpdateAgreedPrice = async (e) => {
    e.preventDefault();
    await handleConfirmOrderAndRequestPayment(e);
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleBulkAdvance = async () => {
    if (selectedIds.length === 0) return;
    if (isFirebaseMode) {
      await bulkAdvanceAdminOrdersApi(selectedIds);
      setOrders(await fetchAdminOrdersApi());
      setSelectedIds([]);
      return;
    }
    const next = orders.map((o) => {
      if (!selectedIds.includes(o.id)) return o;
      const idx = PIPELINE_STEPS.indexOf(o.status);
      if (idx === -1 || idx >= PIPELINE_STEPS.length - 1) return o;
      return { ...o, status: PIPELINE_STEPS[idx + 1] };
    });
    setOrders(saveAdminOrders(next));
    setSelectedIds([]);
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    if (isFirebaseMode) {
      const created = await createAdminOrderApi({
        customerName: newOrder.customerName.trim() || 'Walk-in Client',
        garment: newOrder.garment.trim() || newOrder.category,
        category: newOrder.category,
        fabric: newOrder.fabric,
        amount: Number(newOrder.amount) || 0,
        dueDate: newOrder.dueDate,
        isWalkIn: newOrder.isWalkIn,
        internalNotes: newOrder.internalNotes,
      });
      setOrders([created, ...orders]);
      setCreateOpen(false);
      setNewOrder({ ...newOrder, garment: '', internalNotes: '' });
      return;
    }
    const created = {
      id: `TS${Math.floor(2030 + Math.random() * 899)}`,
      customerId: 'WALK-IN',
      customerName: newOrder.customerName.trim() || 'Walk-in Client',
      garment: newOrder.garment.trim() || newOrder.category,
      category: newOrder.category,
      fabric: newOrder.fabric,
      amount: Number(newOrder.amount) || 0,
      paid: 0,
      status: 'pending',
      priority: 'Normal',
      orderDate: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      dueDate: newOrder.dueDate,
      displayDue: newOrder.dueDate,
      isWalkIn: newOrder.isWalkIn,
      internalNotes: newOrder.internalNotes,
      measurements: { chest: 'TBD', waist: 'TBD', hips: 'TBD', shoulder: 'TBD', sleeve: 'TBD', neck: 'TBD' },
      qcChecklist: {
        measurements: false,
        stitching: false,
        fabric: false,
        accessories: false,
        finishing: false,
        customerInstructions: false,
      },
    };
    setOrders(saveAdminOrders([created, ...orders]));
    setCreateOpen(false);
    setNewOrder({ ...newOrder, garment: '', internalNotes: '' });
  };

  const handleExport = () => {
    exportCsvRows(
      'shape-orders.csv',
      ['Order ID', 'Customer', 'Garment', 'Category', 'Amount', 'Paid', 'Status', 'Due Date'],
      filtered.map((o) => [
        o.id,
        o.customerName,
        o.garment,
        o.category,
        o.amount,
        o.paid,
        o.status,
        o.displayDue,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Admin Operations</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Order Management
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Track online and walk-in orders, update workshop stages, and inspect measurements.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 text-bronze" /> Export CSV
          </Button>
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Create Order
          </Button>
        </div>
      </div>

      {/* Filters & Bulk Actions */}
      <div className="space-y-3 rounded-2xl border border-sand bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {ORDER_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === t.key ? 'bg-navy text-gold-light' : 'bg-cream-light text-navy/75'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-bronze" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ID, customer, garment..."
              className="w-full rounded-xl border border-sand bg-cream-light/60 py-2 pl-9 pr-3 text-xs text-navy focus:border-gold focus:outline-none sm:w-64"
            />
          </div>
        </div>

        {selectedIds.length > 0 ? (
          <div className="flex items-center justify-between rounded-xl border border-gold/40 bg-gold-pale/60 px-4 py-2 text-xs">
            <span className="font-semibold text-navy">
              {selectedIds.length} order(s) selected
            </span>
            <Button variant="primary" size="sm" onClick={handleBulkAdvance}>
              Advance Selected to Next Stage
            </Button>
          </div>
        ) : null}
      </div>

      {/* Mobile Order Cards */}
      <div className="space-y-3 md:hidden">
        {filtered.map((order) => (
          <Card key={order.id} className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(order.id)}
                    onChange={() => toggleSelect(order.id)}
                    className="h-4 w-4 accent-navy"
                  />
                  <span className="font-mono text-xs font-semibold text-navy">#{order.id}</span>
                  {order.isWalkIn ? (
                    <span className="rounded bg-cream-card px-1.5 py-0.5 text-[10px] text-bronze">
                      Walk-in
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-sm font-semibold text-navy">{order.garment}</p>
                <p className="text-xs text-navy/65">
                  {order.customerName} • Due {order.displayDue}
                </p>
              </div>
              <StatusChip status={order.status} />
            </div>
            <div className="flex items-center justify-between border-t border-sand/60 pt-2.5 text-xs">
              <div>
                <span className="font-semibold text-navy">
                  ₹{order.amount.toLocaleString('en-IN')}
                </span>
                <span className="ml-2 text-bronze">
                  (Paid ₹{order.paid.toLocaleString('en-IN')}
                  {order.negotiationStatus ? ` • ${order.negotiationStatus}` : ''})
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setActiveOrder(order);
                  setAgreedPriceInput(String(order.agreedTotal ?? order.amount ?? 0));
                  setDrawerTab('Overview');
                }}
              >
                <Eye className="h-3.5 w-3.5" /> Manage
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Desktop Orders Table */}
      <Card padding="p-0" className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[760px] text-left text-xs">
          <thead className="border-b border-sand bg-cream-light text-[11px] uppercase tracking-wider text-navy/65">
            <tr>
              <th className="px-4 py-3 w-8">
                <span className="sr-only">Select</span>
              </th>
              <th className="px-4 py-3">Order ID</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Garment &amp; Fabric</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Due Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/60">
            {filtered.map((order) => (
              <tr key={order.id} className="hover:bg-cream-light/40">
                <td className="px-4 py-3.5">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(order.id)}
                    onChange={() => toggleSelect(order.id)}
                    className="h-4 w-4 accent-navy"
                  />
                </td>
                <td className="px-4 py-3.5 font-mono font-semibold text-navy">
                  #{order.id}
                  {order.isWalkIn ? (
                    <span className="ml-1.5 rounded bg-cream-card px-1.5 py-0.5 text-[10px] font-sans text-bronze">
                      Walk-in
                    </span>
                  ) : null}
                </td>
                <td className="px-4 py-3.5 font-medium text-navy">{order.customerName}</td>
                <td className="px-4 py-3.5">
                  <p className="font-semibold text-navy">{order.garment}</p>
                  <p className="text-[11px] text-navy/60">
                    {order.category} • {order.fabric}
                  </p>
                </td>
                <td className="px-4 py-3.5">
                  <p className="font-semibold text-navy">₹{order.amount.toLocaleString('en-IN')}</p>
                  <p className="text-[11px] text-bronze">
                    Paid ₹{order.paid.toLocaleString('en-IN')}
                  </p>
                </td>
                <td className="px-4 py-3.5">
                  <StatusChip status={order.status} />
                  {order.negotiationStatus ? (
                    <p className="mt-1 text-[10px] font-semibold text-bronze">
                      {order.negotiationStatus}
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-3.5 text-navy/75">{order.displayDue}</td>
                <td className="px-4 py-3.5 text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setActiveOrder(order);
                      setAgreedPriceInput(String(order.agreedTotal ?? order.amount ?? 0));
                      setDrawerTab('Overview');
                    }}
                  >
                    <Eye className="h-3.5 w-3.5" /> Manage
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Order Detail Drawer Modal */}
      {activeOrder ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-navy/65 backdrop-blur-sm">
          <div className="h-full w-full max-w-xl overflow-y-auto bg-cream-light p-6 shadow-elevated">
            <div className="flex items-start justify-between border-b border-sand pb-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="font-serif text-2xl font-semibold text-navy">
                    Order #{activeOrder.id}
                  </h2>
                  <StatusChip status={activeOrder.status} />
                </div>
                <p className="mt-1 text-xs text-navy/70">
                  {activeOrder.customerName} • {activeOrder.garment}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveOrder(null)}
                className="rounded-lg p-1.5 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 4 Tabs */}
            <div className="mt-4 flex gap-1.5 border-b border-sand pb-3">
              {['Overview', 'Measurements', 'Production', 'Payment'].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDrawerTab(t)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                    drawerTab === t ? 'bg-navy text-gold-light' : 'bg-white text-navy/75'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-4 text-xs">
              {drawerTab === 'Overview' ? (
                <Card className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-navy/55">Category</span>
                      <p className="font-semibold text-navy">{activeOrder.category}</p>
                    </div>
                    <div>
                      <span className="text-navy/55">Fabric</span>
                      <p className="font-semibold text-navy">{activeOrder.fabric}</p>
                    </div>
                    <div>
                      <span className="text-navy/55">Order Date</span>
                      <p className="font-semibold text-navy">{activeOrder.orderDate}</p>
                    </div>
                    <div>
                      <span className="text-navy/55">Due Date</span>
                      <p className="font-semibold text-bronze">{activeOrder.displayDue}</p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-sand/70 bg-cream-light p-3">
                    <span className="font-semibold text-bronze">Order &amp; Payment Flow:</span>
                    <p className="mt-1 font-semibold text-navy">
                      {activeOrder.negotiationStatus || 'Pending Review'} •{' '}
                      {activeOrder.paymentStatus || (activeOrder.paid > 0 ? 'Paid' : 'Unpaid')}
                    </p>
                    {['Pending Review', 'Under Discussion', 'Awaiting Customer Approval'].includes(
                      activeOrder.negotiationStatus || 'Pending Review'
                    ) ? (
                      <form
                        onSubmit={handleConfirmOrderAndRequestPayment}
                        className="mt-3 space-y-2 border-t border-sand/70 pt-3"
                      >
                        <Input
                          label="Confirmed Order Price (₹)"
                          type="number"
                          value={agreedPriceInput}
                          onChange={(e) => setAgreedPriceInput(e.target.value)}
                          required
                        />
                        <Button type="submit" variant="gold" size="sm">
                          <Check className="h-3.5 w-3.5" /> Confirm Order &amp; Request Payment
                        </Button>
                      </form>
                    ) : activeOrder.negotiationStatus === 'Awaiting Payment' ? (
                      <p className="mt-1 text-[11px] text-bronze">
                        Order confirmed by studio. Waiting for customer to complete payment before confirming order.
                      </p>
                    ) : null}
                  </div>
                  <div className="rounded-xl border border-sand/70 bg-cream-light p-3">
                    <span className="font-semibold text-bronze">Internal Tailor Notes:</span>
                    <p className="mt-1 text-navy/80">{activeOrder.internalNotes || 'None'}</p>
                  </div>
                  {activeOrder.referenceImages?.length ? (
                    <div>
                      <span className="font-semibold text-navy/70">Customer Reference Images</span>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {activeOrder.referenceImages.map((img, i) => (
                          <a
                            key={`${img.url}-${i}`}
                            href={img.url}
                            target="_blank"
                            rel="noreferrer"
                            className="block h-14 w-14 overflow-hidden rounded-lg border border-sand"
                          >
                            <img src={img.url} alt={img.name || 'Ref'} className="h-full w-full object-cover" />
                          </a>
                        ))}
                      </div>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button variant="outline" size="sm" onClick={() => window.print()}>
                      <Printer className="h-3.5 w-3.5" /> Print Job Sheet
                    </Button>
                    {activeOrder.status !== 'cancelled' ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => updateOrderStatus(activeOrder.id, 'cancelled')}
                      >
                        Cancel Order
                      </Button>
                    ) : null}
                  </div>
                </Card>
              ) : null}

              {drawerTab === 'Measurements' ? (
                <Card>
                  <p className="mb-3 font-semibold text-navy">Garment Measurement Snapshot</p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {Object.entries(activeOrder.measurements).map(([k, v]) => (
                      <div key={k} className="rounded-xl border border-sand bg-cream-light p-2.5">
                        <span className="capitalize text-navy/55">{k}</span>
                        <p className="font-semibold text-navy">{v}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              ) : null}

              {drawerTab === 'Production' ? (
                <Card className="space-y-4">
                  <p className="font-semibold text-navy">Update Production Stage</p>
                  {activeOrder.paid <= 0 &&
                  !activeOrder.isWalkIn &&
                  ['Pending Review', 'Awaiting Payment', 'Under Discussion', 'Awaiting Customer Approval'].includes(
                    activeOrder.negotiationStatus || 'Pending Review'
                  ) ? (
                    <div className="rounded-xl border border-[#F3C878] bg-status-stitching/60 px-3 py-2 text-[11px] font-semibold text-status-stitching-text">
                      Customer payment has not been received yet ({activeOrder.negotiationStatus || 'Pending Review'}). Once paid, the order status will automatically become Confirmed.
                    </div>
                  ) : null}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {PIPELINE_STEPS.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => updateOrderStatus(activeOrder.id, st)}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2.5 font-semibold transition ${
                          activeOrder.status === st
                            ? 'border-navy bg-navy text-gold-light'
                            : 'border-sand bg-white text-navy hover:border-bronze'
                        }`}
                      >
                        <span>{ADMIN_ORDER_STATUSES[st].label}</span>
                        {activeOrder.status === st ? <Check className="h-3.5 w-3.5" /> : null}
                      </button>
                    ))}
                  </div>
                </Card>
              ) : null}

              {drawerTab === 'Payment' ? (
                <Card className="space-y-2.5">
                  <div className="flex justify-between">
                    <span className="text-navy/60">Order Total</span>
                    <span className="font-semibold text-navy">
                      ₹{activeOrder.amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-navy/60">Amount Paid</span>
                    <span className="font-semibold text-status-completed-text">
                      ₹{activeOrder.paid.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-sand pt-2">
                    <span className="font-semibold text-navy">Outstanding Balance</span>
                    <span className="font-semibold text-bronze">
                      ₹{Math.max(0, activeOrder.amount - activeOrder.paid).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <form onSubmit={handleUpdateAgreedPrice} className="mt-3 space-y-2 border-t border-sand pt-3">
                    <Input
                      label="Update Agreed Final Price (₹)"
                      type="number"
                      value={agreedPriceInput}
                      onChange={(e) => setAgreedPriceInput(e.target.value)}
                    />
                    <Button type="submit" variant="primary" size="sm">
                      Confirm Order &amp; Save Price for Payment
                    </Button>
                  </form>
                </Card>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* Create Walk-In / Manual Order Modal */}
      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">
                Create Manual / Walk-In Order
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateOrder} className="mt-4 space-y-3.5">
              <Input
                label="Customer Name"
                value={newOrder.customerName}
                onChange={(e) => setNewOrder({ ...newOrder, customerName: e.target.value })}
                required
              />
              <Input
                label="Garment Title"
                placeholder="e.g., Navy Three-Piece Wedding Suit"
                value={newOrder.garment}
                onChange={(e) => setNewOrder({ ...newOrder, garment: e.target.value })}
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-navy/80">Category</span>
                  <select
                    value={newOrder.category}
                    onChange={(e) => setNewOrder({ ...newOrder, category: e.target.value })}
                    className="w-full rounded-xl border border-sand bg-white px-3 py-2 text-xs font-semibold text-navy"
                  >
                    {GARMENT_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <Input
                  label="Quoted Amount (₹)"
                  type="number"
                  value={newOrder.amount}
                  onChange={(e) => setNewOrder({ ...newOrder, amount: e.target.value })}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Fabric"
                  value={newOrder.fabric}
                  onChange={(e) => setNewOrder({ ...newOrder, fabric: e.target.value })}
                />
                <Input
                  label="Target Due Date"
                  type="date"
                  value={newOrder.dueDate}
                  onChange={(e) => setNewOrder({ ...newOrder, dueDate: e.target.value })}
                />
              </div>
              <Input
                label="Internal Tailor Notes"
                value={newOrder.internalNotes}
                onChange={(e) => setNewOrder({ ...newOrder, internalNotes: e.target.value })}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Create Order
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
