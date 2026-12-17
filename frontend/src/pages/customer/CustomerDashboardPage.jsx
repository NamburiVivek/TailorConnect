import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  CreditCard,
  Image as ImageIcon,
  Ruler,
  Shirt,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Card, OrderTracker, StatusChip } from '../../components/ui';
import { mapAdminStatusToCustomer } from '../../constants/tailoring';
import { useAuth } from '../../context/AuthContext';
import {
  getAddresses,
  getAppointments,
  getCustomerOrders,
  getMeasurementHistory,
} from '../../services/customerService';

const QUICK_ACTIONS = [
  { label: 'Book Appointment', to: '/account/appointments/book', icon: Calendar },
  { label: 'Add / Update Measurements', to: '/account/measurements', icon: Ruler },
  { label: 'Create Custom Order', to: '/collections', icon: Shirt },
  { label: 'Explore Fabrics', to: '/fabrics', icon: Sparkles },
  { label: 'Browse Design Gallery', to: '/design-gallery', icon: ImageIcon },
];

export function CustomerDashboardPage() {
  const { user } = useAuth();
  const orders = getCustomerOrders();
  const measurements = getMeasurementHistory();
  const appointments = getAppointments();
  const addresses = getAddresses();

  const hasMeasurements = Boolean(user?.measurements) || measurements.length > 0;
  const hasStyle = Boolean(user?.stylePreferences?.styles?.length);
  const hasProfileDetails = addresses.length > 0;

  const completeness =
    25 + (hasStyle ? 25 : 0) + (hasMeasurements ? 25 : 0) + (hasProfileDetails ? 25 : 0);

  const nextAppointment = appointments.find((a) => a.status === 'Upcoming');
  const outstandingTotal = orders.reduce(
    (sum, o) => sum + Math.max(0, o.price - o.paidAmount),
    0
  );

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-navy-banner p-6 text-white shadow-card sm:p-8">
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            background:
              'radial-gradient(circle at 85% 30%, rgba(245, 206, 117, 0.35), transparent 55%)',
          }}
        />
        <div className="relative max-w-xl">
          <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
            Welcome Back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}!
          </h1>
          <p className="mt-2 text-sm text-white/75">
            Manage your orders, measurements, appointments, and style preferences in one place.
          </p>
          <div className="mt-4 h-0.5 w-14 bg-gold-light" />
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="font-serif text-xl font-semibold text-navy">Quick Actions</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.label}
                to={action.to}
                className="group flex items-center justify-between rounded-2xl border border-sand bg-white px-4 py-3.5 shadow-card transition hover:border-gold hover:bg-cream-light"
              >
                <div className="space-y-1.5">
                  <Icon className="h-5 w-5 text-bronze" strokeWidth={1.75} />
                  <p className="text-xs font-semibold leading-snug text-navy">{action.label}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-bronze/70 transition group-hover:translate-x-0.5" />
              </Link>
            );
          })}
        </div>
      </div>

      {/* My Orders + Profile Completeness */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <div className="flex items-center justify-between border-b border-sand/60 pb-3">
            <h2 className="font-serif text-xl font-semibold text-navy">My Orders</h2>
            <Link
              to="/account/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-bronze hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-4 divide-y divide-sand/60">
            {orders.slice(0, 2).map((order) => {
              const customerView = mapAdminStatusToCustomer(order.adminStatus);
              return (
                <div
                  key={order.id}
                  className="flex flex-col gap-4 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center"
                >
                  <div
                    className={`h-16 w-16 shrink-0 rounded-xl bg-gradient-to-br ${order.swatch} p-2 text-[10px] font-semibold text-gold-light flex items-end`}
                  >
                    #{order.id}
                  </div>
                  <div className="flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <Link
                          to={`/account/orders/${order.id}`}
                          className="text-sm font-semibold text-navy hover:text-bronze"
                        >
                          Order #{order.id}
                        </Link>
                        <p className="text-xs text-navy/65">{order.garmentName}</p>
                      </div>
                      <StatusChip status={order.adminStatus} label={customerView.badgeLabel} />
                    </div>
                    <OrderTracker adminStatus={order.adminStatus} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="flex flex-col justify-between lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-navy">
                Your Profile Completeness
              </h2>
              <span className="text-sm font-semibold text-bronze">{completeness}%</span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-cream-card">
              <div
                className="h-full rounded-full bg-gold-gradient transition-all"
                style={{ width: `${completeness}%` }}
              />
            </div>

            <ul className="mt-5 space-y-2.5 text-sm">
              <li className="flex items-center gap-2.5 text-navy/85">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span>Account Created</span>
              </li>
              <li className="flex items-center gap-2.5 text-navy/85">
                {hasStyle ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : (
                  <Circle className="h-4 w-4 text-sand" />
                )}
                <span>Style Preferences</span>
              </li>
              <li className="flex items-center gap-2.5 text-navy/85">
                {hasMeasurements ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : (
                  <Circle className="h-4 w-4 text-sand" />
                )}
                <span>Measurements (Optional)</span>
              </li>
              <li className="flex items-center gap-2.5 text-navy/85">
                {hasProfileDetails ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : (
                  <Circle className="h-4 w-4 text-sand" />
                )}
                <span>Delivery &amp; Profile Details</span>
              </li>
            </ul>
          </div>

          <Link to="/account/settings" className="mt-6 block">
            <Button variant="outline" className="w-full">
              Manage Your Profile <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </Card>
      </div>

      {/* Next Appointment + Outstanding Balance Strip */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cream-light text-bronze border border-sand">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-bronze">
                Next Studio Appointment
              </p>
              {nextAppointment ? (
                <>
                  <p className="mt-1 text-sm font-semibold text-navy">
                    {nextAppointment.type} • {nextAppointment.displayDate} at {nextAppointment.time}
                  </p>
                  <p className="text-xs text-navy/60">{nextAppointment.relatedOrder}</p>
                </>
              ) : (
                <p className="mt-1 text-xs text-navy/65">No upcoming studio bookings.</p>
              )}
            </div>
          </div>
          <Link to="/account/appointments">
            <Button variant="outline" size="sm">
              View
            </Button>
          </Link>
        </Card>

        <Card className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cream-light text-bronze border border-sand">
              <CreditCard className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-bronze">
                Outstanding Balance
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold text-navy">
                ₹{outstandingTotal.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-navy/60">Across active bespoke orders</p>
            </div>
          </div>
          <Link to="/account/payments">
            <Button variant="primary" size="sm">
              Payments
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}
