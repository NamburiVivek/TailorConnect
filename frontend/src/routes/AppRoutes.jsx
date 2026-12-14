import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '../layouts/AdminLayout';
import { CustomerLayout } from '../layouts/CustomerLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { AdminDashboardPage, AdminModuleShell } from '../pages/admin/AdminPortalShells';
import {
  CustomerAppointmentsPage,
  CustomerBookAppointmentPage,
  CustomerDashboardPage,
  CustomerFavouritesPage,
  CustomerMeasurementsPage,
  CustomerNotificationsPage,
  CustomerOrderDetailsPage,
  CustomerOrdersPage,
  CustomerPaymentsPage,
  CustomerPaymentSubpage,
  CustomerSettingsPage,
} from '../pages/customer/CustomerPortalShells';
import { AdminLoginPage, LoginPage, RegisterPage } from '../pages/public/AuthPages';
import { DesignSystemPage } from '../pages/public/DesignSystemPage';
import { HomePage } from '../pages/public/HomePage';
import {
  CollectionsPage,
  DesignGalleryPage,
  FabricsPage,
  ServicesPage,
} from '../pages/public/PublicCatalogShells';
import { ProtectedRoute } from './ProtectedRoute';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Storefront & Customer Auth */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/collections" element={<CollectionsPage />} />
        <Route path="/design-gallery" element={<DesignGalleryPage />} />
        <Route path="/fabrics" element={<FabricsPage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/design-system" element={<DesignSystemPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      {/* Protected Customer Portal */}
      <Route element={<ProtectedRoute allowedRole="customer" />}>
        <Route path="/account" element={<CustomerLayout />}>
          <Route index element={<CustomerDashboardPage />} />
          <Route path="measurements" element={<CustomerMeasurementsPage />} />
          <Route path="orders" element={<CustomerOrdersPage />} />
          <Route path="orders/:orderId" element={<CustomerOrderDetailsPage />} />
          <Route path="appointments" element={<CustomerAppointmentsPage />} />
          <Route path="appointments/book" element={<CustomerBookAppointmentPage />} />
          <Route path="favourites" element={<CustomerFavouritesPage />} />
          <Route path="payments" element={<CustomerPaymentsPage />} />
          <Route
            path="payments/checkout"
            element={
              <CustomerPaymentSubpage
                title="Make Payment"
                description="4-step Razorpay checkout: Select Item → Payment Method → Pay → Confirmation."
              />
            }
          />
          <Route
            path="payments/history"
            element={
              <CustomerPaymentSubpage
                title="Payment History"
                description="Filterable ledger of all transactions, PDF receipts, and retry actions."
              />
            }
          />
          <Route
            path="payments/methods"
            element={
              <CustomerPaymentSubpage
                title="Saved Payment Methods"
                description="Tokenised masked cards, UPI IDs, net banking, and wallets."
              />
            }
          />
          <Route
            path="payments/confirmation"
            element={
              <CustomerPaymentSubpage
                title="Payment Confirmation"
                description="Verified transaction summary, receipt resend, and next order step."
              />
            }
          />
          <Route
            path="payments/invoice/:invoiceId"
            element={
              <CustomerPaymentSubpage
                title="Invoice & Receipt"
                description="Itemised studio tax invoice, payment timeline, print and PDF download."
              />
            }
          />
          <Route path="settings" element={<CustomerSettingsPage />} />
          <Route path="notifications" element={<CustomerNotificationsPage />} />
        </Route>
      </Route>

      {/* Admin Authentication */}
      <Route path="/admin/login" element={<AdminLoginPage />} />

      {/* Protected Admin (Tailor) Portal */}
      <Route element={<ProtectedRoute allowedRole="admin" />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route
            path="orders"
            element={
              <AdminModuleShell
                title="Order Management"
                description="Manage customer and walk-in orders, production stage transitions, measurements, and invoices."
                phaseLabel="Phase 7"
                plannedItems={[
                  'Status Tabs (All, Pending, In Production, QC, Completed, Cancelled)',
                  'Detail Drawer: Overview, Measurements, Production, Payment',
                  'Walk-In / Manual Order Creation & CSV Export',
                ]}
              />
            }
          />
          <Route
            path="production"
            element={
              <AdminModuleShell
                title="Production Management"
                description="Kanban workflow across Cutting, Stitching, Finishing, Quality Check, and Completed with QC checklist."
                phaseLabel="Phase 9"
                plannedItems={[
                  'Kanban, List & Timeline Views',
                  'Quality Check Pass/Fail Checklist',
                  'Overdue Deadlines & Internal Tailor Notes',
                ]}
              />
            }
          />
          <Route
            path="appointments"
            element={
              <AdminModuleShell
                title="Appointment Management"
                description="Studio calendar, slot capacity, holiday blocks, double-booking prevention, and confirmations."
                phaseLabel="Phase 8"
                plannedItems={[
                  'Day / Week / Month Calendar & Pending Queue',
                  'Confirm, Reschedule, Complete & No-Show Actions',
                  'Working Hours & Slot Rules',
                ]}
              />
            }
          />
          <Route
            path="customers"
            element={
              <AdminModuleShell
                title="Customer Management"
                description="Customer directory with measurement history, orders, appointments, payments, and private notes."
                phaseLabel="Phase 5 & Phase 7"
                plannedItems={[
                  'Directory Search, Segments & Export',
                  '6-Tab Customer Profile View',
                  'Safe Deactivate / Reactivate (No Hard Delete)',
                ]}
              />
            }
          />
          <Route
            path="products"
            element={
              <AdminModuleShell
                title="Products & Designs"
                description="Manage Men's & Women's garment catalog, sizes, fabric links, and neckline/sleeve/embroidery options."
                phaseLabel="Phase 6"
                plannedItems={[
                  '12+ Men’s & Women’s Garment Categories',
                  'Customisation Options Builder',
                  'Fabric Linking & Draft/Active Publishing',
                ]}
              />
            }
          />
          <Route
            path="fabrics"
            element={
              <AdminModuleShell
                title="Fabric Management"
                description="Maintain fabric records, swatches, pricing, colours, and stock availability."
                phaseLabel="Phase 6"
                plannedItems={[
                  'Fabric Swatches & Material Metadata',
                  'Per-Meter Pricing & Stock Status',
                  'Garment Compatibility Mapping',
                ]}
              />
            }
          />
          <Route
            path="inventory"
            element={
              <AdminModuleShell
                title="Inventory Management"
                description="Track fabrics, accessories, trims, packaging, and tools with Stock In/Out, adjustments, and valuation."
                phaseLabel="Phase 9"
                plannedItems={[
                  'Stock In (Supplier & Invoice), Stock Out (Order Linked)',
                  'Low-Stock & Reorder Level Alerts',
                  'Material Usage & Valuation Reports',
                ]}
              />
            }
          />
          <Route
            path="quotations"
            element={
              <AdminModuleShell
                title="Quotations"
                description="Review quotation requests, build itemised pricing, send quotes, and track acceptance before payment."
                phaseLabel="Phase 7 & Phase 10"
                plannedItems={[
                  'Itemised Cost Builder (Stitching, Fabric, Embroidery, Alterations)',
                  'Sent / Accepted / Rejected / Expired Lifecycle',
                  'PDF Export & Payment Lock Until Accepted',
                ]}
              />
            }
          />
          <Route
            path="payments"
            element={
              <AdminModuleShell
                title="Payments (Admin)"
                description="Monitor received payments, advances, cash entries, refunds, and downloadable receipts."
                phaseLabel="Phase 10"
                plannedItems={[
                  'Record Offline / Cash Payments',
                  'Refund Processing & Receipt Resend',
                  'Payment Ledger Export',
                ]}
              />
            }
          />
          <Route
            path="reviews"
            element={
              <AdminModuleShell
                title="Reviews Moderation"
                description="Publish, hide, reply to, and feature verified customer reviews on the public homepage."
                phaseLabel="Phase 11"
                plannedItems={[
                  'Published / Pending / Hidden Moderation Tabs',
                  'Customer Photo Review Inspection',
                  'Homepage Feature Toggle',
                ]}
              />
            }
          />
          <Route
            path="notifications"
            element={
              <AdminModuleShell
                title="Notifications Center"
                description="Send and schedule Email, WhatsApp, and In-App notifications using studio templates."
                phaseLabel="Phase 11"
                plannedItems={[
                  'Scheduled & Template Campaigns',
                  'Order, Fitting & Payment Triggers',
                  'Delivery Tracking & Duplicate Guard',
                ]}
              />
            }
          />
          <Route
            path="reports"
            element={
              <AdminModuleShell
                title="Reports & Analytics"
                description="Revenue trends, product performance, customer retention, and inventory exports (PDF / Excel)."
                phaseLabel="Phase 12"
                plannedItems={[
                  'Recharts Revenue & Collection Trends',
                  'Category & Product Performance',
                  'PDF / Excel Report Exports',
                ]}
              />
            }
          />
          <Route
            path="settings"
            element={
              <AdminModuleShell
                title="Shop Settings"
                description="Configure SHAPE studio profile, working hours, policies, Razorpay/Firebase/Resend integrations, and website toggles."
                phaseLabel="Phase 5 & Phase 12"
                plannedItems={[
                  'Studio Branding, Hours & Policies',
                  'Razorpay, Resend & WhatsApp Integrations',
                  'Website Visibility Toggles & Backups',
                ]}
              />
            }
          />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
