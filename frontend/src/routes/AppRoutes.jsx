import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '../layouts/AdminLayout';
import { CustomerLayout } from '../layouts/CustomerLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { AdminAppointmentsPage } from '../pages/admin/AdminAppointmentsPage';
import { AdminFabricsPage, AdminProductsPage } from '../pages/admin/AdminCatalogPages';
import { AdminCustomersPage } from '../pages/admin/AdminCustomersPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminInventoryPage } from '../pages/admin/AdminInventoryPage';
import { AdminOrdersPage } from '../pages/admin/AdminOrdersPage';
import {
  AdminNotificationsPage,
  AdminPaymentsPage,
  AdminReviewsPage,
} from '../pages/admin/AdminPaymentsAndReviewsPages';
import { AdminProductionPage } from '../pages/admin/AdminProductionPage';
import { AdminQuotationsPage } from '../pages/admin/AdminQuotationsPage';
import {
  AdminReportsPage,
  AdminSettingsPage,
} from '../pages/admin/AdminReportsAndSettingsPages';
import {
  CustomerAppointmentsPage,
  CustomerBookAppointmentPage,
} from '../pages/customer/AppointmentsPages';
import { CreateCustomOrderPage } from '../pages/customer/CreateCustomOrderPage';
import { CustomerDashboardPage } from '../pages/customer/CustomerDashboardPage';
import { CustomerFavouritesPage } from '../pages/customer/FavouriteDesignsPage';
import { CustomerMeasurementsPage } from '../pages/customer/MeasurementsPage';
import {
  CustomerOrderDetailsPage,
  CustomerOrdersPage,
} from '../pages/customer/OrdersPages';
import {
  CustomerCheckoutPage,
  CustomerInvoicePage,
  CustomerPaymentConfirmationPage,
  CustomerPaymentHistoryPage,
  CustomerPaymentMethodsPage,
  CustomerPaymentsPage,
} from '../pages/customer/PaymentsPages';
import {
  CustomerNotificationsPage,
  CustomerSettingsPage,
} from '../pages/customer/SettingsPages';
import { AdminLoginPage, LoginPage, RegisterPage } from '../pages/public/AuthPages';
import { CollectionsPage } from '../pages/public/CollectionsPage';
import { DesignGalleryPage } from '../pages/public/DesignGalleryPage';
import { DesignSystemPage } from '../pages/public/DesignSystemPage';
import { FabricsPage } from '../pages/public/FabricsPage';
import { HomePage } from '../pages/public/HomePage';
import { ServicesPage } from '../pages/public/ServicesPage';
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
  );
}
