import {
  AlertTriangle,
  CalendarClock,
  IndianRupee,
  Plus,
  Scissors,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PhasePlaceholderPage } from '../../components/common/PhasePlaceholderPage';
import { Button, Card, Eyebrow, StatusChip } from '../../components/ui';

const ADMIN_KPIS = [
  { label: 'Total Orders', value: '—', note: 'Firestore live count', to: '/admin/orders', icon: ShoppingBag },
  { label: 'In Production', value: '—', note: 'Cutting → QC stages', to: '/admin/production', icon: Scissors },
  { label: "Today's Appointments", value: '—', note: 'Studio schedule', to: '/admin/appointments', icon: CalendarClock },
  { label: 'Total Customers', value: '—', note: 'Registered profiles', to: '/admin/customers', icon: Users },
  { label: 'Monthly Revenue', value: '—', note: 'Verified receipts', to: '/admin/payments', icon: IndianRupee },
];

export function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Eyebrow>Tailor Studio Overview</Eyebrow>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-navy">Admin Dashboard</h1>
          <p className="mt-1 text-sm text-navy/70">
            Phase 1 operational shell — live metrics and charts will hydrate from Firestore in Phase 5.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/admin/orders">
            <Button variant="primary" size="sm">
              <Plus className="h-4 w-4" /> Create Order
            </Button>
          </Link>
          <Link to="/admin/appointments">
            <Button variant="outline" size="sm">New Appointment</Button>
          </Link>
        </div>
      </div>

      {/* 5 Clickable Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {ADMIN_KPIS.map((kpi) => {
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
              <p className="mt-3 font-serif text-2xl font-semibold text-navy">{kpi.value}</p>
              <p className="mt-1 text-[11px] text-navy/55">{kpi.note}</p>
            </Link>
          );
        })}
      </div>

      {/* Production Breakdown + Alerts Shell */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <div className="flex items-center justify-between border-b border-sand/60 pb-3">
            <h2 className="font-serif text-xl font-semibold text-navy">
              Production Pipeline Stages
            </h2>
            <Link to="/admin/production" className="text-xs font-semibold text-bronze hover:underline">
              Open Kanban →
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <StatusChip status="pending" />
            <StatusChip status="cutting" />
            <StatusChip status="stitching" />
            <StatusChip status="finishing" />
            <StatusChip status="quality_check" />
            <StatusChip status="completed" />
          </div>
          <p className="mt-4 text-xs leading-relaxed text-navy/65">
            Order overview Recharts graphs (received vs. completed) and stage counts connect to
            Firestore collections in Phase 5 & Phase 9.
          </p>
        </Card>

        <Card className="lg:col-span-5">
          <div className="flex items-center gap-2 text-bronze">
            <AlertTriangle className="h-4 w-4" />
            <h2 className="font-serif text-xl font-semibold text-navy">Studio Alerts</h2>
          </div>
          <div className="mt-4 space-y-2.5 text-xs">
            <div className="rounded-xl border border-sand/70 bg-cream-light px-3.5 py-2.5 text-navy/80">
              Overdue Orders monitor — ready for Firestore query binding
            </div>
            <div className="rounded-xl border border-sand/70 bg-cream-light px-3.5 py-2.5 text-navy/80">
              Low-Stock Fabric & Trim alerts — linked to Inventory module
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function AdminModuleShell({ title, description, phaseLabel, plannedItems }) {
  return (
    <PhasePlaceholderPage
      eyebrow="Admin Operations"
      title={title}
      description={description}
      phaseLabel={phaseLabel}
      plannedItems={plannedItems}
      primaryAction={{ label: 'Back to Admin Dashboard', to: '/admin/dashboard' }}
    />
  );
}
