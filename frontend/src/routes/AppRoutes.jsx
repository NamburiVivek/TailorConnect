import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '../layouts/AdminLayout';
import { CustomerLayout } from '../layouts/CustomerLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { AdminLoginPage, LoginPage, RegisterPage } from '../pages/public/AuthPages';
import { HomePage } from '../pages/public/HomePage';
import { ProtectedRoute } from './ProtectedRoute';

// Lazy-loaded Public secondary routes
const CollectionsPage = lazy(() =>
  import('../pages/public/CollectionsPage').then((m) => ({ default: m.CollectionsPage }))
);
const DesignGalleryPage = lazy(() =>
  import('../pages/public/DesignGalleryPage').then((m) => ({ default: m.DesignGalleryPage }))
);
const FabricsPage = lazy(() =>
  import('../pages/public/FabricsPage').then((m) => ({ default: m.FabricsPage }))
);
const ServicesPage = lazy(() =>
  import('../pages/public/ServicesPage').then((m) => ({ default: m.ServicesPage }))
);
const DesignSystemPage = lazy(() =>
  import('../pages/public/DesignSystemPage').then((m) => ({ default: m.DesignSystemPage }))
);
const ContactPage = lazy(() =>
  import('../pages/public/LegalAndContactPages').then((m) => ({ default: m.ContactPage }))
);
const LegalPage = lazy(() =>
  import('../pages/public/LegalAndContactPages').then((m) => ({ default: m.LegalPage }))
);

// Lazy-loaded Customer Portal
const CustomerDashboardPage = lazy(() =>
  import('../pages/customer/CustomerDashboardPage').then((m) => ({
    default: m.CustomerDashboardPage,
  }))
);
const CustomerMeasurementsPage = lazy(() =>
  import('../pages/customer/MeasurementsPage').then((m) => ({
    default: m.CustomerMeasurementsPage,
  }))
);
const CustomerOrdersPage = lazy(() =>
  import('../pages/customer/OrdersPages').then((m) => ({ default: m.CustomerOrdersPage }))
);
const CustomerOrderDetailsPage = lazy(() =>
  import('../pages/customer/OrdersPages').then((m) => ({
    default: m.CustomerOrderDetailsPage,
  }))
);
const CreateCustomOrderPage = lazy(() =>
  import('../pages/customer/CreateCustomOrderPage').then((m) => ({
    default: m.CreateCustomOrderPage,
  }))
);
const CustomerAppointmentsPage = lazy(() =>
  import('../pages/customer/AppointmentsPages').then((m) => ({
    default: m.CustomerAppointmentsPage,
  }))
);
const CustomerBookAppointmentPage = lazy(() =>
  import('../pages/customer/AppointmentsPages').then((m) => ({
    default: m.CustomerBookAppointmentPage,
  }))
);
const CustomerFavouritesPage = lazy(() =>
  import('../pages/customer/FavouriteDesignsPage').then((m) => ({
    default: m.CustomerFavouritesPage,
  }))
);
const CustomerPaymentsPage = lazy(() =>
  import('../pages/customer/PaymentsPages').then((m) => ({ default: m.CustomerPaymentsPage }))
);
const CustomerCheckoutPage = lazy(() =>
  import('../pages/customer/PaymentsPages').then((m) => ({ default: m.CustomerCheckoutPage }))
);
const CustomerPaymentHistoryPage = lazy(() =>
  import('../pages/customer/PaymentsPages').then((m) => ({
    default: m.CustomerPaymentHistoryPage,
  }))
);
const CustomerPaymentMethodsPage = lazy(() =>
  import('../pages/customer/PaymentsPages').then((m) => ({
    default: m.CustomerPaymentMethodsPage,
  }))
);
const CustomerPaymentConfirmationPage = lazy(() =>
  import('../pages/customer/PaymentsPages').then((m) => ({
    default: m.CustomerPaymentConfirmationPage,
  }))
);
const CustomerInvoicePage = lazy(() =>
  import('../pages/customer/PaymentsPages').then((m) => ({ default: m.CustomerInvoicePage }))
);
const CustomerSettingsPage = lazy(() =>
  import('../pages/customer/SettingsPages').then((m) => ({ default: m.CustomerSettingsPage }))
);
const CustomerNotificationsPage = lazy(() =>
  import('../pages/customer/SettingsPages').then((m) => ({
    default: m.CustomerNotificationsPage,
  }))
);

// Lazy-loaded Admin Portal
const AdminDashboardPage = lazy(() =>
  import('../pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminOrdersPage = lazy(() =>
  import('../pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminProductionPage = lazy(() =>
  import('../pages/admin/AdminProductionPage').then((m) => ({
    default: m.AdminProductionPage,
  }))
);
const AdminAppointmentsPage = lazy(() =>
  import('../pages/admin/AdminAppointmentsPage').then((m) => ({
    default: m.AdminAppointmentsPage,
  }))
);
const AdminCustomersPage = lazy(() =>
  import('../pages/admin/AdminCustomersPage').then((m) => ({
    default: m.AdminCustomersPage,
  }))
);
const AdminProductsPage = lazy(() =>
  import('../pages/admin/AdminCatalogPages').then((m) => ({ default: m.AdminProductsPage }))
);
const AdminFabricsPage = lazy(() =>
  import('../pages/admin/AdminCatalogPages').then((m) => ({ default: m.AdminFabricsPage }))
);
const AdminInventoryPage = lazy(() =>
  import('../pages/admin/AdminInventoryPage').then((m) => ({
    default: m.AdminInventoryPage,
  }))
);
const AdminQuotationsPage = lazy(() =>
  import('../pages/admin/AdminQuotationsPage').then((m) => ({
    default: m.AdminQuotationsPage,
  }))
);
const AdminPaymentsPage = lazy(() =>
  import('../pages/admin/AdminPaymentsAndReviewsPages').then((m) => ({
    default: m.AdminPaymentsPage,
  }))
);
const AdminReviewsPage = lazy(() =>
  import('../pages/admin/AdminPaymentsAndReviewsPages').then((m) => ({
    default: m.AdminReviewsPage,
  }))
);
const AdminNotificationsPage = lazy(() =>
  import('../pages/admin/AdminPaymentsAndReviewsPages').then((m) => ({
    default: m.AdminNotificationsPage,
  }))
);
const AdminReportsPage = lazy(() =>
  import('../pages/admin/AdminReportsAndSettingsPages').then((m) => ({
    default: m.AdminReportsPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import('../pages/admin/AdminReportsAndSettingsPages').then((m) => ({
    default: m.AdminSettingsPage,
  }))
);

function RouteLoader() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center p-8 text-xs font-semibold uppercase tracking-widest text-bronze">
      Loading SHAPE Studio...
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        {/* Public Storefront & Customer Auth */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/collections" element={<CollectionsPage />} />
          <Route path="/design-gallery" element={<DesignGalleryPage />} />
          <Route path="/fabrics" element={<FabricsPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<LegalPage type="privacy" />} />
          <Route path="/terms" element={<LegalPage type="terms" />} />
          <Route path="/design-system" element={<DesignSystemPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* Protected Customer Portal */}
        <Route element={<ProtectedRoute allowedRole="customer" />}>
          <Route path="/account" element={<CustomerLayout />}>
            <Route index element={<CustomerDashboardPage />} />
            <Route path="collections" element={<CollectionsPage />} />
            <Route path="design-gallery" element={<DesignGalleryPage />} />
            <Route path="fabrics" element={<FabricsPage />} />
            <Route path="services" element={<ServicesPage />} />
            <Route path="measurements" element={<CustomerMeasurementsPage />} />
            <Route path="orders" element={<CustomerOrdersPage />} />
            <Route path="orders/new" element={<CreateCustomOrderPage />} />
            <Route path="orders/:orderId" element={<CustomerOrderDetailsPage />} />
            <Route path="appointments" element={<CustomerAppointmentsPage />} />
            <Route path="appointments/book" element={<CustomerBookAppointmentPage />} />
            <Route path="favourites" element={<CustomerFavouritesPage />} />
            <Route path="payments" element={<CustomerPaymentsPage />} />
            <Route path="payments/checkout" element={<CustomerCheckoutPage />} />
            <Route path="payments/history" element={<CustomerPaymentHistoryPage />} />
            <Route path="payments/methods" element={<CustomerPaymentMethodsPage />} />
            <Route path="payments/confirmation" element={<CustomerPaymentConfirmationPage />} />
            <Route path="payments/invoice/:invoiceId" element={<CustomerInvoicePage />} />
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
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="production" element={<AdminProductionPage />} />
            <Route path="appointments" element={<AdminAppointmentsPage />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="fabrics" element={<AdminFabricsPage />} />
            <Route path="inventory" element={<AdminInventoryPage />} />
            <Route path="quotations" element={<AdminQuotationsPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="reviews" element={<AdminReviewsPage />} />
            <Route path="notifications" element={<AdminNotificationsPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
