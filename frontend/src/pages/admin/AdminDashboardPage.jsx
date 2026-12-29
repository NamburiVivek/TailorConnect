import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  IndianRupee,
  PackageOpen,
  Plus,
  Scissors,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button, Card, Eyebrow, StatusChip } from '../../components/ui';
import { ADMIN_ORDER_STATUSES } from '../../constants/tailoring';
import { useAuth } from '../../context/AuthContext';
import {
  fetchAdminAppointmentsApi,
  fetchAdminCustomersApi,
  fetchAdminInventoryApi,
  fetchAdminOrdersApi,
  fetchAdminPaymentsApi,
  getAdminAppointments,
  getAdminCustomers,
  getAdminOrders,
  getAdminPayments,
  getInventory,
} from '../../services/adminService';

export function AdminDashboardPage() {
  const { isFirebaseMode } = useAuth();
  const [granularity, setGranularity] = useState('Monthly');

  const [orders, setOrders] = useState(() => (isFirebaseMode ? [] : getAdminOrders()));
  const [customers, setCustomers] = useState(() => (isFirebaseMode ? [] : getAdminCustomers()));
  const [appointments, setAppointments] = useState(() =>
    isFirebaseMode ? [] : getAdminAppointments()
  );
  const [inventory, setInventory] = useState(() => (isFirebaseMode ? [] : getInventory()));
  const [payments, setPayments] = useState(() => (isFirebaseMode ? [] : getAdminPayments()));

  useEffect(() => {
    if (!isFirebaseMode) return;
    fetchAdminOrdersApi().then(setOrders).catch(() => {});
    fetchAdminCustomersApi().then(setCustomers).catch(() => {});
    fetchAdminAppointmentsApi().then(setAppointments).catch(() => {});
    fetchAdminInventoryApi().then((d) => setInventory(d.items || [])).catch(() => {});
    fetchAdminPaymentsApi().then(setPayments).catch(() => {});
  }, [isFirebaseMode]);

  const todayIso = new Date().toISOString().slice(0, 10);

  const inProductionCount = orders.filter((o) =>
    ['cutting', 'stitching', 'finishing', 'quality_check'].includes(o.status)
  ).length;

  const todayAppointments = appointments.filter(
    (a) => a.date === todayIso && a.status !== 'Cancelled'
  );

  const monthlyRevenue = payments
    .filter((p) => p.status === 'Received' || p.status === 'Successful')
    .reduce((sum, p) => sum + p.amount, 0);

  const lowStockItems = inventory.filter((item) => item.quantity <= item.reorderLevel);
  const overdueOrders = orders.filter(
    (o) =>
      o.status !== 'completed' &&
      o.status !== 'cancelled' &&
      /^\d{4}-\d{2}-\d{2}$/.test(o.dueDate || '') &&
      o.dueDate <= todayIso
  );

  const overviewSeries = useMemo(() => {
    const groups = new Map();
    for (const o of orders) {
      const key =
        granularity === 'Monthly'
          ? (o.orderDate || o.date || todayIso).slice(-8)
          : granularity === 'Weekly'
            ? o.dueDate || o.orderDate || todayIso
            : o.orderDate || o.date || todayIso;
      const entry = groups.get(key) || { period: key, received: 0, completed: 0 };
      entry.received += 1;
      if (o.status === 'completed') entry.completed += 1;
      groups.set(key, entry);
    }
    const list = Array.from(groups.values());
    return list.length > 0 ? list : [{ period: todayIso, received: 0, completed: 0 }];
  }, [orders, granularity, todayIso]);

  const stageBreakdown = useMemo(
    () =>
      ['cutting', 'stitching', 'finishing', 'quality_check', 'completed'].map((key) => ({
        stage: ADMIN_ORDER_STATUSES[key].label,
        key,
        count: orders.filter((o) => o.status === key).length,
      })),
    [orders]
  );

  const kpis = [
    {
      label: 'Total Orders',
      value: orders.length,
      note: 'Active & archived',
      to: '/admin/orders',
      icon: ShoppingBag,
    },
    {
      label: 'In Production',
      value: inProductionCount,
      note: 'Cutting → QC',
      to: '/admin/production',
      icon: Scissors,
    },
    {
      label: "Today's Appointments",
      value: todayAppointments.length,
      note: 'Scheduled studio visits',
      to: '/admin/appointments',
      icon: CalendarClock,
    },
    {
      label: 'Total Customers',
      value: customers.length,
      note: 'Active client profiles',
      to: '/admin/customers',
      icon: Users,
    },
    {
      label: 'Collected Revenue',
      value: `₹${monthlyRevenue.toLocaleString('en-IN')}`,
      note: 'Verified studio receipts',
      to: '/admin/payments',
      icon: IndianRupee,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <Eyebrow>Tailor Studio Operations</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy sm:text-4xl">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-navy/70">
            Live overview of orders, workshop stages, studio appointments, and inventory alerts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/admin/orders">
            <Button variant="primary" size="sm">
              <Plus className="h-4 w-4" /> Create Order
            </Button>
          </Link>
          <Link to="/admin/appointments">
            <Button variant="outline" size="sm">
              New Appointment
            </Button>
          </Link>
          <Link to="/admin/products">
            <Button variant="outline" size="sm">
              Add Design
            </Button>
          </Link>
          <Link to="/admin/fabrics">
            <Button variant="outline" size="sm">
              <Sparkles className="h-3.5 w-3.5 text-bronze" /> Add Fabric
            </Button>
          </Link>
        </div>
      </div>

      {/* 5 Clickable KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={kpi.label}
              to={kpi.to}
              className="rounded-2xl border border-sand/80 bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:border-gold"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-navy/65">{kpi.label}</span>
                <Icon className="h-4 w-4 text-bronze" />
              </div>
              <p className="mt-3 font-serif text-3xl font-semibold text-navy">{kpi.value}</p>
              <p className="mt-1 text-[11px] text-navy/55">{kpi.note}</p>
            </Link>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand/60 pb-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-navy">
                Orders Overview (Received vs Completed)
              </h2>
              <p className="text-xs text-navy/60">Workshop throughput across selected window</p>
            </div>

            <div className="inline-flex rounded-xl border border-sand bg-cream-light p-0.5">
              {['Daily', 'Weekly', 'Monthly'].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGranularity(g)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                    granularity === g ? 'bg-navy text-gold-light' : 'text-navy/65 hover:text-navy'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overviewSeries}>
                <defs>
                  <linearGradient id="shapeGoldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E1A031" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#E1A031" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="shapeNavyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00131E" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#00131E" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9E2D8" />
                <XAxis dataKey="period" tick={{ fontSize: 11, fill: '#00131E' }} />
                <YAxis tick={{ fontSize: 11, fill: '#00131E' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#D7CFC4',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="received"
                  name="Received"
                  stroke="#00131E"
                  strokeWidth={2}
                  fill="url(#shapeNavyGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="completed"
                  name="Completed"
                  stroke="#E1A031"
                  strokeWidth={2.5}
                  fill="url(#shapeGoldGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <div className="flex items-center justify-between border-b border-sand/60 pb-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-navy">
                Production Status Breakdown
              </h2>
              <p className="text-xs text-navy/60">Active garments per workshop stage</p>
            </div>
            <Link to="/admin/production" className="text-xs font-semibold text-bronze hover:underline">
              Kanban →
            </Link>
          </div>

          <div className="mt-4 h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E9E2D8" />
                <XAxis dataKey="stage" tick={{ fontSize: 10, fill: '#00131E' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#00131E' }} />
                <Tooltip />
                <Bar dataKey="count" name="Orders" fill="#AE6223" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {stageBreakdown.map((item) => (
              <div key={item.key} className="flex items-center gap-1.5">
                <StatusChip status={item.key} />
                <span className="text-xs font-semibold text-navy">{item.count}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Recent Orders + Today's Appointments + Alerts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <div className="flex items-center justify-between border-b border-sand/60 pb-3">
            <h2 className="font-serif text-xl font-semibold text-navy">Recent Orders</h2>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-bronze hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-3 divide-y divide-sand/60">
            {orders.slice(0, 4).map((o) => (
              <div key={o.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                <div>
                  <p className="font-semibold text-navy">
                    #{o.id} • {o.garment}
                  </p>
                  <p className="text-navy/60">
                    {o.customerName} • Due {o.displayDue}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-navy">
                    ₹{o.amount.toLocaleString('en-IN')}
                  </span>
                  <StatusChip status={o.status} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-3">
          <div className="flex items-center justify-between border-b border-sand/60 pb-3">
            <h2 className="font-serif text-xl font-semibold text-navy">Today&apos;s Visits</h2>
            <Link to="/admin/appointments" className="text-xs font-semibold text-bronze hover:underline">
              Calendar →
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {todayAppointments.length === 0 ? (
              <p className="text-xs text-navy/60">No visits scheduled today.</p>
            ) : (
              todayAppointments.map((apt) => (
                <div
                  key={apt.id}
                  className="rounded-xl border border-sand/70 bg-cream-light/60 p-3 text-xs"
                >
                  <p className="font-semibold text-navy">{apt.time} • {apt.customerName}</p>
                  <p className="text-bronze">{apt.type}</p>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="lg:col-span-3">
          <div className="flex items-center gap-2 border-b border-sand/60 pb-3 text-bronze">
            <AlertTriangle className="h-4 w-4" />
            <h2 className="font-serif text-xl font-semibold text-navy">Studio Alerts</h2>
          </div>
          <div className="mt-3 space-y-2.5 text-xs">
            <Link
              to="/admin/production"
              className="block rounded-xl border border-[#F5C5B6] bg-status-pending p-3 text-status-pending-text hover:opacity-90"
            >
              <strong>{overdueOrders.length} Priority / Due Orders</strong>
              <p className="mt-0.5 text-[11px]">Check workshop deadlines</p>
            </Link>
            <Link
              to="/admin/inventory"
              className="block rounded-xl border border-[#F3C878] bg-status-stitching p-3 text-status-stitching-text hover:opacity-90"
            >
              <strong className="inline-flex items-center gap-1">
                <PackageOpen className="h-3.5 w-3.5" /> {lowStockItems.length} Low / Out-of-Stock Items
              </strong>
              <p className="mt-0.5 text-[11px]">
                {lowStockItems.map((i) => i.name.split(' ')[0]).join(', ')}
              </p>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
