import { useEffect, useMemo, useState } from 'react';
import { Download, Eye, Plus, Search, UserCheck, UserX, X } from 'lucide-react';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import {
  createAdminCustomerApi,
  exportCsvRows,
  fetchAdminCustomersApi,
  fetchAdminOrdersApi,
  getAdminCustomers,
  getAdminOrders,
  saveAdminCustomers,
  toggleAdminCustomerActiveApi,
} from '../../services/adminService';

const PROFILE_TABS = ['Overview', 'Measurements', 'Orders', 'Appointments', 'Payments', 'Notes'];

export function AdminCustomersPage() {
  const { isFirebaseMode } = useAuth();
  const [customers, setCustomers] = useState(() => (isFirebaseMode ? [] : getAdminCustomers()));
  const [orders, setOrders] = useState(() => (isFirebaseMode ? [] : getAdminOrders()));

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchAdminCustomersApi().then(setCustomers).catch(() => {});
    fetchAdminOrdersApi().then(setOrders).catch(() => {});
  }, [isFirebaseMode]);

  const [query, setQuery] = useState('');
  const [segment, setSegment] = useState('All');
  const [activeCustomer, setActiveCustomer] = useState(null);
  const [drawerTab, setDrawerTab] = useState('Overview');
  const [addOpen, setAddOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    email: '',
    phone: '',
    segment: 'New',
    preferences: '',
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      const matchSeg = segment === 'All' || c.segment === segment;
      const matchQ =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q);
      return matchSeg && matchQ;
    });
  }, [customers, query, segment]);

  const toggleActive = async (id) => {
    if (isFirebaseMode) {
      const res = await toggleAdminCustomerActiveApi(id);
      setCustomers(customers.map((c) => (c.id === id ? { ...c, active: res.active } : c)));
      if (activeCustomer?.id === id) setActiveCustomer({ ...activeCustomer, active: res.active });
      return;
    }
    const next = customers.map((c) => (c.id === id ? { ...c, active: !c.active } : c));
    setCustomers(saveAdminCustomers(next));
    if (activeCustomer?.id === id) setActiveCustomer({ ...activeCustomer, active: !activeCustomer.active });
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (isFirebaseMode) {
      const created = await createAdminCustomerApi(newCustomer);
      setCustomers([created, ...customers]);
      setAddOpen(false);
      setNewCustomer({ name: '', email: '', phone: '', segment: 'New', preferences: '' });
      return;
    }
    const created = {
      id: `CUST-${Math.floor(110 + Math.random() * 889)}`,
      ...newCustomer,
      active: true,
      joinedDate: 'Today',
      ordersCount: 0,
      totalSpent: 0,
      measurements: 'Pending studio measurement',
      notes: '',
    };
    setCustomers(saveAdminCustomers([created, ...customers]));
    setAddOpen(false);
    setNewCustomer({ name: '', email: '', phone: '', segment: 'New', preferences: '' });
  };

  const handleExport = () => {
    exportCsvRows(
      'shape-customers.csv',
      ['ID', 'Name', 'Email', 'Phone', 'Segment', 'Orders', 'Total Spent', 'Active'],
      filtered.map((c) => [c.id, c.name, c.email, c.phone, c.segment, c.ordersCount, c.totalSpent, c.active])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Client Directory</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Customer Management
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            View client profiles, measurement snapshots, order history, and studio notes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 text-bronze" /> Export
          </Button>
          <Button variant="primary" size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" /> Add Customer
          </Button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Total Customers</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-navy">{customers.length}</p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Active Profiles</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-status-completed-text">
            {customers.filter((c) => c.active).length}
          </p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Repeat &amp; VIP</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-bronze">
            {customers.filter((c) => c.segment === 'Repeat' || c.segment === 'VIP').length}
          </p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">New Clients</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-navy">
            {customers.filter((c) => c.segment === 'New').length}
          </p>
        </Card>
      </div>

      {/* Search & Segments */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-sand bg-white p-4 shadow-sm sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {['All', 'VIP', 'Repeat', 'Active', 'New'].map((seg) => (
            <button
              key={seg}
              type="button"
              onClick={() => setSegment(seg)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                segment === seg ? 'bg-navy text-gold-light' : 'bg-cream-light text-navy/75'
              }`}
            >
              {seg}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-bronze" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, phone..."
            className="w-full rounded-xl border border-sand bg-cream-light/60 py-2 pl-9 pr-3 text-xs text-navy focus:border-gold focus:outline-none sm:w-64"
          />
        </div>
      </div>

      {/* Mobile Customer Cards */}
      <div className="space-y-3 md:hidden">
        {filtered.map((cust) => (
          <Card key={cust.id} className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-navy">{cust.name}</p>
                <p className="text-[11px] font-mono text-bronze">
                  {cust.id} • {cust.segment}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                  cust.active
                    ? 'bg-status-completed text-status-completed-text'
                    : 'bg-status-cancelled text-status-cancelled-text'
                }`}
              >
                {cust.active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="text-xs text-navy/70">
              {cust.email} • {cust.phone}
            </p>
            <div className="flex items-center justify-between border-t border-sand/60 pt-2.5 text-xs">
              <span className="font-semibold text-navy">
                {cust.ordersCount} orders • ₹{cust.totalSpent.toLocaleString('en-IN')}
              </span>
              <div className="flex gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setActiveCustomer(cust);
                    setDrawerTab('Overview');
                  }}
                >
                  <Eye className="h-3.5 w-3.5" /> Profile
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleActive(cust.id)}
                >
                  {cust.active ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Desktop Table */}
      <Card padding="p-0" className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[700px] text-left text-xs">
          <thead className="border-b border-sand bg-cream-light text-[11px] uppercase tracking-wider text-navy/65">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Contact</th>
              <th className="px-4 py-3">Segment</th>
              <th className="px-4 py-3">Orders</th>
              <th className="px-4 py-3">Total Spent</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/60">
            {filtered.map((cust) => (
              <tr key={cust.id} className="hover:bg-cream-light/40">
                <td className="px-4 py-3.5">
                  <p className="font-semibold text-navy">{cust.name}</p>
                  <p className="text-[11px] font-mono text-bronze">{cust.id}</p>
                </td>
                <td className="px-4 py-3.5 text-navy/75">
                  {cust.email}
                  <br />
                  <span className="text-[11px]">{cust.phone}</span>
                </td>
                <td className="px-4 py-3.5">
                  <span className="rounded-full bg-cream-card px-2.5 py-0.5 text-[11px] font-semibold text-bronze">
                    {cust.segment}
                  </span>
                </td>
                <td className="px-4 py-3.5 font-semibold text-navy">{cust.ordersCount}</td>
                <td className="px-4 py-3.5 font-semibold text-navy">
                  ₹{cust.totalSpent.toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      cust.active
                        ? 'bg-status-completed text-status-completed-text'
                        : 'bg-status-cancelled text-status-cancelled-text'
                    }`}
                  >
                    {cust.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-right">
                  <div className="inline-flex gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setActiveCustomer(cust);
                        setDrawerTab('Overview');
                      }}
                    >
                      <Eye className="h-3.5 w-3.5" /> Profile
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleActive(cust.id)}
                      title={cust.active ? 'Deactivate' : 'Reactivate'}
                    >
                      {cust.active ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* 6-Tab Customer Profile Drawer */}
      {activeCustomer ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-navy/65 backdrop-blur-sm">
          <div className="h-full w-full max-w-xl overflow-y-auto bg-cream-light p-6 shadow-elevated">
            <div className="flex items-start justify-between border-b border-sand pb-4">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-navy">
                  {activeCustomer.name}
                </h2>
                <p className="text-xs text-navy/65">
                  {activeCustomer.email} • {activeCustomer.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveCustomer(null)}
                className="rounded-lg p-1.5 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5 border-b border-sand pb-3">
              {PROFILE_TABS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setDrawerTab(t)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    drawerTab === t ? 'bg-navy text-gold-light' : 'bg-white text-navy/75'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="mt-5 text-xs">
              {drawerTab === 'Overview' ? (
                <Card className="space-y-3">
                  <p>
                    <strong className="text-bronze">Segment:</strong> {activeCustomer.segment}
                  </p>
                  <p>
                    <strong className="text-bronze">Joined:</strong> {activeCustomer.joinedDate}
                  </p>
                  <p>
                    <strong className="text-bronze">Preferences:</strong> {activeCustomer.preferences}
                  </p>
                </Card>
              ) : null}

              {drawerTab === 'Measurements' ? (
                <Card>
                  <p className="font-semibold text-navy">Latest Body Measurements</p>
                  <p className="mt-2 text-navy/80">{activeCustomer.measurements}</p>
                </Card>
              ) : null}

              {drawerTab === 'Orders' ? (
                <Card className="space-y-2.5">
                  {orders
                    .filter((o) => o.customerId === activeCustomer.id || o.customerName === activeCustomer.name)
                    .map((o) => (
                      <div key={o.id} className="flex justify-between border-b border-sand/60 pb-2 last:border-0">
                        <span>#{o.id} — {o.garment}</span>
                        <span className="font-semibold">₹{o.amount.toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                </Card>
              ) : null}

              {drawerTab === 'Appointments' || drawerTab === 'Payments' ? (
                <Card>
                  <p className="text-navy/75">
                    Linked {drawerTab.toLowerCase()} records for {activeCustomer.name} ({activeCustomer.ordersCount}{' '}
                    orders, ₹{activeCustomer.totalSpent.toLocaleString('en-IN')} total).
                  </p>
                </Card>
              ) : null}

              {drawerTab === 'Notes' ? (
                <Card>
                  <p className="font-semibold text-bronze">Internal Tailor Notes</p>
                  <p className="mt-2 text-navy/80">{activeCustomer.notes || 'No studio notes yet.'}</p>
                </Card>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {/* Add Customer Modal */}
      {addOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold text-navy">Add Customer</h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="mt-4 space-y-3.5">
              <Input
                label="Full Name"
                value={newCustomer.name}
                onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                required
              />
              <Input
                label="Email"
                type="email"
                value={newCustomer.email}
                onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                required
              />
              <Input
                label="Phone"
                value={newCustomer.phone}
                onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                required
              />
              <Input
                label="Style Preferences"
                placeholder="e.g., Slim Fit • Suits & Shirts"
                value={newCustomer.preferences}
                onChange={(e) => setNewCustomer({ ...newCustomer, preferences: e.target.value })}
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setAddOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Save Customer
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
