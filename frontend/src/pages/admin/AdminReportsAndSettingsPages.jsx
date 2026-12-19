import { useMemo, useState } from 'react';
import { Check, Download, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { REVENUE_SERIES } from '../../data/mockAdminData';
import {
  exportCsvRows,
  getAdminCustomers,
  getAdminOrders,
  getAdminPayments,
  getInventory,
  getShopSettings,
  saveShopSettings,
} from '../../services/adminService';

const REPORT_TABS = ['Overview', 'Sales', 'Order', 'Customer', 'Inventory'];

export function AdminReportsPage() {
  const [reportTab, setReportTab] = useState('Overview');
  const orders = useMemo(() => getAdminOrders(), []);
  const customers = useMemo(() => getAdminCustomers(), []);
  const payments = useMemo(() => getAdminPayments(), []);
  const inventory = useMemo(() => getInventory(), []);

  const totalRevenue = payments
    .filter((p) => p.status === 'Received')
    .reduce((s, p) => s + p.amount, 0);

  const avgOrderValue =
    orders.length > 0
      ? Math.round(orders.reduce((s, o) => s + o.amount, 0) / orders.length)
      : 0;

  const categoryPerformance = useMemo(() => {
    const map = {};
    orders.forEach((o) => {
      map[o.category] = (map[o.category] || 0) + o.amount;
    });
    return Object.entries(map).map(([category, value]) => ({ category, value }));
  }, [orders]);

  const handleExportReport = () => {
    exportCsvRows(
      `shape-${reportTab.toLowerCase()}-report.csv`,
      ['Period', 'Orders Received', 'Orders Completed', 'Revenue (INR)'],
      REVENUE_SERIES.Monthly.map((r) => [r.period, r.received, r.completed, r.revenue])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end print:hidden">
        <div>
          <Eyebrow>Studio Insights</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Reports &amp; Analytics
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Track revenue trends, category performance, customer retention, and inventory valuation.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4 text-bronze" /> Print PDF
          </Button>
          <Button variant="primary" size="sm" onClick={handleExportReport}>
            <Download className="h-4 w-4" /> Export Excel / CSV
          </Button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-sand bg-white p-3 shadow-sm print:hidden">
        {REPORT_TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setReportTab(t)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
              reportTab === t ? 'bg-navy text-gold-light' : 'bg-cream-light text-navy/75'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Business Overview KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Total Orders</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-navy">{orders.length}</p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Payments Received</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-status-completed-text">
            ₹{totalRevenue.toLocaleString('en-IN')}
          </p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Average Order Value</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-navy">
            ₹{avgOrderValue.toLocaleString('en-IN')}
          </p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Customers</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-navy">{customers.length}</p>
        </Card>
        <Card padding="p-4">
          <span className="text-xs text-navy/60">Inventory SKUs</span>
          <p className="mt-1 font-serif text-2xl font-semibold text-bronze">{inventory.length}</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <h2 className="font-serif text-xl font-semibold text-navy">
            {reportTab} Trend — Monthly Revenue (₹)
          </h2>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={REVENUE_SERIES.Monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9E2D8" />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#00131E' }} />
                <YAxis tick={{ fontSize: 11, fill: '#00131E' }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue (₹)"
                  stroke="#AE6223"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#E1A031' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <h2 className="font-serif text-xl font-semibold text-navy">
            Garment Category Revenue
          </h2>
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryPerformance} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E9E2D8" />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#00131E' }} />
                <YAxis dataKey="category" type="category" width={120} tick={{ fontSize: 10, fill: '#00131E' }} />
                <Tooltip />
                <Bar dataKey="value" name="Order Value (₹)" fill="#00131E" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const [settings, setSettings] = useState(() => getShopSettings());
  const [tab, setTab] = useState('shop');
  const [savedBanner, setSavedBanner] = useState('');

  const handleSave = (e) => {
    e?.preventDefault();
    saveShopSettings(settings);
    setSavedBanner('Shop settings saved successfully.');
    setTimeout(() => setSavedBanner(''), 2500);
  };

  const handleBackup = () => {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shape-studio-settings-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Studio Configuration</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Shop Settings
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Manage SHAPE branding, studio working hours, policies, website toggles, and backups.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={handleBackup}>
          <Download className="h-4 w-4 text-bronze" /> Backup JSON
        </Button>
      </div>

      {savedBanner ? (
        <div className="rounded-xl border border-[#9FD0B0] bg-status-completed px-4 py-2.5 text-xs font-semibold text-status-completed-text">
          {savedBanner}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-sand bg-white p-2 shadow-sm">
        {[
          ['shop', 'Shop Profile & Hours'],
          ['policies', 'Studio Policies'],
          ['website', 'Website & Integrations'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              tab === key ? 'bg-navy text-gold-light' : 'text-navy/75 hover:bg-cream-light'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSave}>
        {tab === 'shop' ? (
          <Card className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Shop Name"
              value={settings.shopName}
              onChange={(e) => setSettings({ ...settings, shopName: e.target.value })}
            />
            <Input
              label="Tagline"
              value={settings.tagline}
              onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
            />
            <Input
              label="Contact Email"
              value={settings.email}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
            />
            <Input
              label="Phone"
              value={settings.phone}
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
            />
            <Input
              label="Studio Address"
              className="sm:col-span-2"
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
            />
            <Input
              label="Working Days"
              value={settings.workingDays}
              onChange={(e) => setSettings({ ...settings, workingDays: e.target.value })}
            />
            <Input
              label="Working Hours"
              value={settings.workingHours}
              onChange={(e) => setSettings({ ...settings, workingHours: e.target.value })}
            />
          </Card>
        ) : null}

        {tab === 'policies' ? (
          <Card className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-navy/80">
                Cancellation &amp; Rescheduling Policy
              </span>
              <textarea
                rows={3}
                value={settings.cancellationPolicy}
                onChange={(e) => setSettings({ ...settings, cancellationPolicy: e.target.value })}
                className="w-full rounded-xl border border-sand bg-cream-light/60 p-3 text-xs text-navy"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-navy/80">
                Alteration &amp; Fitting Policy
              </span>
              <textarea
                rows={3}
                value={settings.alterationPolicy}
                onChange={(e) => setSettings({ ...settings, alterationPolicy: e.target.value })}
                className="w-full rounded-xl border border-sand bg-cream-light/60 p-3 text-xs text-navy"
              />
            </label>
          </Card>
        ) : null}

        {tab === 'website' ? (
          <Card className="space-y-3">
            {[
              ['onlineAppointmentsEnabled', 'Enable Online Studio Appointments'],
              ['showReviewsPublic', 'Show Published Reviews on Homepage'],
              ['showFabricStockPublic', 'Display Live Fabric Stock Badges'],
              ['razorpayEnabled', 'Razorpay Payments Integration'],
              ['resendEnabled', 'Resend Email Receipts'],
              ['whatsappEnabled', 'WhatsApp Business Notifications'],
            ].map(([key, label]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-sand/70 bg-cream-light/50 p-3.5 text-xs font-semibold text-navy"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings[key])}
                  onChange={(e) => setSettings({ ...settings, [key]: e.target.checked })}
                  className="h-4 w-4 accent-navy"
                />
              </label>
            ))}
          </Card>
        ) : null}

        <div className="mt-5 flex justify-end">
          <Button type="submit" variant="primary" size="sm">
            <Check className="h-4 w-4" /> Save Settings
          </Button>
        </div>
      </form>
    </div>
  );
}
