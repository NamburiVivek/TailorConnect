import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  Heart,
  Image as ImageIcon,
  Ruler,
  Shirt,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PhasePlaceholderPage } from '../../components/common/PhasePlaceholderPage';
import { Button, Card, OrderTracker, StatusChip } from '../../components/ui';
import { mapAdminStatusToCustomer } from '../../constants/tailoring';

const QUICK_ACTIONS = [
  { label: 'Book Appointment', to: '/account/appointments/book', icon: Calendar },
  { label: 'Add / Update Measurements', to: '/account/measurements', icon: Ruler },
  { label: 'Create Custom Order', to: '/collections', icon: Shirt },
  { label: 'Explore Fabrics', to: '/fabrics', icon: Sparkles },
  { label: 'Browse Design Gallery', to: '/design-gallery', icon: ImageIcon },
];

const SAMPLE_ORDERS = [
  { id: 'TS2026', garment: 'Custom Suit', adminStatus: 'stitching' },
  { id: 'TS2025', garment: 'Formal Shirt (2)', adminStatus: 'completed' },
];

export function CustomerDashboardPage() {
  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-navy-banner p-6 text-white shadow-card sm:p-8">
        <div className="max-w-xl">
          <h1 className="font-serif text-3xl font-semibold sm:text-4xl">Welcome Back!</h1>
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

      {/* Recent Orders + Profile Completeness */}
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
            {SAMPLE_ORDERS.map((order) => {
              const customerView = mapAdminStatusToCustomer(order.adminStatus);
              return (
                <div key={order.id} className="space-y-3 py-4 first:pt-1 last:pb-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Link
                        to={`/account/orders/${order.id}`}
                        className="text-sm font-semibold text-navy hover:text-bronze"
                      >
                        Order #{order.id}
                      </Link>
                      <p className="text-xs text-navy/60">{order.garment}</p>
                    </div>
                    <StatusChip status={order.adminStatus} label={customerView.badgeLabel} />
                  </div>
                  <OrderTracker adminStatus={order.adminStatus} />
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
              <span className="text-sm font-semibold text-bronze">80%</span>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-cream-card">
              <div className="h-full w-4/5 rounded-full bg-gold-gradient" />
            </div>

            <ul className="mt-5 space-y-2.5 text-sm">
              <li className="flex items-center gap-2.5 text-navy/85">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span>Account Created</span>
              </li>
              <li className="flex items-center gap-2.5 text-navy/85">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span>Style Preferences</span>
              </li>
              <li className="flex items-center gap-2.5 text-navy/85">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span>Measurements (Optional)</span>
              </li>
              <li className="flex items-center gap-2.5 text-navy/55">
                <Circle className="h-4 w-4 text-sand" />
                <span>Profile Details</span>
              </li>
            </ul>
          </div>

          <Link to="/account/settings" className="mt-6 block">
            <Button variant="outline" className="w-full">
              Complete Your Profile <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}

export function CustomerMeasurementsPage() {
  return (
    <PhasePlaceholderPage
      eyebrow="Customer Portal"
      title="My Measurements"
      description="Manage your latest body measurements, measurement history with 'Current' badge, and the interactive measurement guide."
      phaseLabel="Phase 4 & Phase 7"
      plannedItems={[
        'Latest Measurements (Height, Weight, Chest, Waist, Hips, Shoulder, Sleeve, Neck)',
        'Edit & Add New Measurement Entry',
        'Measurement History with Current Badge',
        'Visual Measurement Guide Modal',
      ]}
      primaryAction={{ label: 'Back to Dashboard', to: '/account' }}
    />
  );
}

export function CustomerOrdersPage() {
  return (
    <PhasePlaceholderPage
      eyebrow="Customer Portal"
      title="My Orders"
      description="Track all bespoke orders across All Orders, In Progress, Ready for Pickup, and Completed tabs."
      phaseLabel="Phase 4 & Phase 7"
      plannedItems={[
        'Status Tabs & Search by Order ID',
        '4-Step Customer Progress Tracker',
        'View Order Details & Timeline',
        'Create Custom Order Shortcut',
      ]}
      primaryAction={{ label: 'Sample Order #TS2026', to: '/account/orders/TS2026' }}
    />
  );
}

export function CustomerOrderDetailsPage() {
  return (
    <PhasePlaceholderPage
      eyebrow="Customer Portal"
      title="Order Details"
      description="Garment specification, measurements snapshot used for this order, status timeline, alteration requests, and invoice download."
      phaseLabel="Phase 7"
      plannedItems={[
        'Order Summary & 4-Step Progress',
        'Garment, Fabric & Fit Specifications',
        'Measurements Snapshot',
        'Status Timeline, Message Tailor & Download Invoice',
      ]}
      primaryAction={{ label: 'Back to My Orders', to: '/account/orders' }}
    />
  );
}

export function CustomerAppointmentsPage() {
  return (
    <PhasePlaceholderPage
      eyebrow="Customer Portal"
      title="Appointments"
      description="View upcoming, completed, and cancelled fittings along with studio hours and reschedule actions."
      phaseLabel="Phase 8"
      plannedItems={[
        'Next-Appointment Highlight Card',
        'Upcoming / Completed / Cancelled Tabs',
        'Reschedule or Cancel Booking',
        '4-Step Appointment Booking Flow',
      ]}
      primaryAction={{ label: 'Book New Appointment', to: '/account/appointments/book' }}
    />
  );
}

export function CustomerBookAppointmentPage() {
  return (
    <PhasePlaceholderPage
      eyebrow="Customer Portal"
      title="Book Appointment"
      description="4-step studio booking: Select Type → Choose Date → Choose Time Slot → Additional Notes & Confirmation."
      phaseLabel="Phase 8"
      plannedItems={[
        'Step 1: Consultation / Fitting / Alteration Type',
        'Step 2: Studio Availability Calendar',
        'Step 3: Time Slot Picker',
        'Step 4: Notes & Booking Confirmation',
      ]}
      primaryAction={{ label: 'View Appointments', to: '/account/appointments' }}
    />
  );
}

export function CustomerFavouritesPage() {
  return (
    <PhasePlaceholderPage
      eyebrow="Customer Portal"
      title="Favourite Designs"
      description="Saved bespoke styles across men's and women's collections with category, fabric, and colour filters."
      phaseLabel="Phase 4 & Phase 6"
      plannedItems={[
        'Saved Suits, Shirts, Sherwanis, Kurtis, Lehengas & Sarees',
        'Filter by Category, Fabric & Colour',
        'Create Custom Order from Saved Design',
      ]}
      primaryAction={{ label: 'Browse Design Gallery', to: '/design-gallery' }}
    />
  );
}

export function CustomerPaymentsPage() {
  return (
    <PhasePlaceholderPage
      eyebrow="Customer Portal"
      title="Payments Overview"
      description="Track total paid, outstanding balances, Razorpay quick-pay options, invoices, and saved payment methods."
      phaseLabel="Phase 10"
      plannedItems={[
        'Outstanding Balances & Pending Payments',
        'Make Payment (Razorpay UPI / Cards / Net Banking)',
        'Transaction History & PDF Receipts',
        'Tokenised Saved Payment Methods',
      ]}
      primaryAction={{ label: 'Make Payment Shell', to: '/account/payments/checkout' }}
    />
  );
}

export function CustomerPaymentSubpage({ title, description }) {
  return (
    <PhasePlaceholderPage
      eyebrow="Customer Payments"
      title={title}
      description={description}
      phaseLabel="Phase 10"
      plannedItems={[
        'Backend-Verified Razorpay Status',
        'Shop-Approved Amount Guardrails',
        'PDF Receipt & Invoice View',
      ]}
      primaryAction={{ label: 'Payments Overview', to: '/account/payments' }}
    />
  );
}

export function CustomerSettingsPage() {
  return (
    <PhasePlaceholderPage
      eyebrow="Customer Portal"
      title="Profile & Tailoring Settings"
      description="Manage personal details, delivery/billing addresses, tailoring fit preferences, security, and data controls."
      phaseLabel="Phase 4"
      plannedItems={[
        'Personal Info & Avatar',
        'Address Book (Default Billing & Delivery)',
        'Tailoring Fit, Fabrics & Unit Preferences (cm/in)',
        'Notification Preferences & Account Security',
      ]}
      primaryAction={{ label: 'Notification Settings', to: '/account/notifications' }}
    />
  );
}

export function CustomerNotificationsPage() {
  return (
    <PhasePlaceholderPage
      eyebrow="Customer Portal"
      title="Notification Settings"
      description="Control email, browser push, mobile push channels, and Do Not Disturb quiet hours."
      phaseLabel="Phase 11"
      plannedItems={[
        'Order, Appointment & Payment Alerts',
        'Email & Push Previews',
        'Do Not Disturb Window',
      ]}
      primaryAction={{ label: 'Profile Settings', to: '/account/settings' }}
    />
  );
}
