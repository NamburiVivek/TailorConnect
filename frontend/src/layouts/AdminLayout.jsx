import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  CalendarClock,
  CreditCard,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Scissors,
  Search,
  Settings,
  Shirt,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/common/BrandLogo';
import { LogoutConfirmModal } from '../components/common/LogoutConfirmModal';
import { useAuth } from '../context/AuthContext';
import {
  fetchAdminCustomersApi,
  fetchAdminOrdersApi,
  fetchAdminProductsApi,
  getAdminCustomers,
  getAdminOrders,
  getAdminProducts,
} from '../services/adminService';

const ADMIN_SIDEBAR = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Orders', to: '/admin/orders', icon: ShoppingBag },
  { label: 'Production', to: '/admin/production', icon: Scissors },
  { label: 'Appointments', to: '/admin/appointments', icon: CalendarClock },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Products & Designs', to: '/admin/products', icon: Shirt },
  { label: 'Fabrics', to: '/admin/fabrics', icon: Sparkles },
  { label: 'Inventory', to: '/admin/inventory', icon: Package },
  { label: 'Quotations', to: '/admin/quotations', icon: FileText },
  { label: 'Payments', to: '/admin/payments', icon: CreditCard },
  { label: 'Reviews', to: '/admin/reviews', icon: Star },
  { label: 'Notifications', to: '/admin/notifications', icon: Bell },
  { label: 'Reports & Analytics', to: '/admin/reports', icon: BarChart3 },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const { user, logout, isFirebaseMode } = useAuth();
  const navigate = useNavigate();
  const [liveOrders, setLiveOrders] = useState([]);
  const [liveCustomers, setLiveCustomers] = useState([]);
  const [liveProducts, setLiveProducts] = useState([]);

  useEffect(() => {
    if (!isFirebaseMode || !searchFocused) return;
    fetchAdminOrdersApi().then(setLiveOrders).catch(() => {});
    fetchAdminCustomersApi().then(setLiveCustomers).catch(() => {});
    fetchAdminProductsApi().then(setLiveProducts).catch(() => {});
  }, [isFirebaseMode, searchFocused]);

  const globalHits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const sourceOrders = isFirebaseMode ? liveOrders : getAdminOrders();
    const sourceCustomers = isFirebaseMode ? liveCustomers : getAdminCustomers();
    const sourceProducts = isFirebaseMode ? liveProducts : getAdminProducts();
    const orders = sourceOrders
      .filter((o) => o.id.toLowerCase().includes(q) || o.garment.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q))
      .map((o) => ({ id: o.id, title: `#${o.id} — ${o.garment}`, tag: 'Order', to: '/admin/orders' }));
    const customers = sourceCustomers
      .filter((c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q))
      .map((c) => ({ id: c.id, title: c.name, tag: 'Customer', to: '/admin/customers' }));
    const products = sourceProducts
      .filter((p) => p.title.toLowerCase().includes(q))
      .map((p) => ({ id: p.id, title: p.title, tag: 'Design', to: '/admin/products' }));
    return [...orders, ...customers, ...products].slice(0, 6);
  }, [searchQuery, isFirebaseMode, liveOrders, liveCustomers, liveProducts]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        const input = document.getElementById('admin-global-search');
        input?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutModalOpen(false);
      navigate('/admin/login');
    } finally {
      setLoggingOut(false);
    }
  };

  const SidebarList = ({ onNavigate }) => (
    <nav className="space-y-1 px-3 py-4" aria-label="Admin sidebar">
      <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-light/60">
        Tailor Studio Operations
      </p>
      {ADMIN_SIDEBAR.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-all ${
                isActive
                  ? 'sidebar-link-active shadow-sm'
                  : 'text-white/75 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span className="truncate">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-col bg-cream text-navy">
      {/* Admin Top Header */}
      <header className="sticky top-0 z-40 border-b border-gold/15 bg-navy text-white">
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Toggle admin sidebar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 lg:hidden"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link to="/admin/dashboard">
              <BrandLogo variant="dark" size="sm" badge="Admin" />
            </Link>
          </div>

          {/* Global Search (Ctrl+K) */}
          <div className="relative hidden max-w-md flex-1 md:block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-light/70" />
            <input
              id="admin-global-search"
              type="search"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search orders, customers, designs..."
              className={`w-full rounded-xl border bg-navy-800/90 py-2 pl-10 pr-16 text-xs text-white placeholder:text-white/45 focus:outline-none ${
                searchFocused ? 'border-gold-light' : 'border-white/15'
              }`}
            />
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-white/60">
              Ctrl+K
            </kbd>

            {searchQuery.trim() && searchFocused ? (
              <div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-2xl border border-gold/25 bg-navy-800 p-2 text-xs shadow-elevated">
                {globalHits.length === 0 ? (
                  <p className="px-3 py-2 text-white/60">No matching orders, customers, or designs.</p>
                ) : (
                  globalHits.map((hit) => (
                    <button
                      key={`${hit.tag}-${hit.id}`}
                      type="button"
                      onMouseDown={() => {
                        setSearchQuery('');
                        navigate(hit.to);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-white/10"
                    >
                      <span className="font-medium text-white">{hit.title}</span>
                      <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-semibold text-gold-light">
                        {hit.tag}
                      </span>
                    </button>
                  ))
                )}
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/admin/notifications"
              aria-label="Admin notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-gold-light"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-gold-light" />
            </Link>
            <Link
              to="/design-system"
              aria-label="Design system help"
              className="hidden h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-gold-light sm:inline-flex"
            >
              <HelpCircle className="h-4 w-4" />
            </Link>
            <div className="hidden items-center gap-2 rounded-full border border-white/15 bg-navy-800 px-3 py-1.5 text-xs sm:flex">
              <span className="h-2 w-2 rounded-full bg-success" />
              <span className="font-medium text-white/90">{user?.name || 'Admin'}</span>
            </div>
            <button
              type="button"
              onClick={() => setLogoutModalOpen(true)}
              title="Logout"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 px-3 text-xs font-medium text-white/85 transition hover:border-gold/50 hover:text-gold-light"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop Admin Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-gold/10 bg-navy-800 lg:block">
          <SidebarList />
        </aside>

        {/* Mobile Admin Drawer */}
        {sidebarOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-navy/60"
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="relative z-10 w-64 overflow-y-auto bg-navy-800 shadow-elevated">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
                <BrandLogo variant="dark" size="sm" badge="Admin" />
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="rounded-lg p-1 text-white/70 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <SidebarList onNavigate={() => setSidebarOpen(false)} />
            </aside>
          </div>
        ) : null}

        {/* Cream Workspace */}
        <main className="flex-1 overflow-x-hidden p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Quick-Nav */}
      <nav
        aria-label="Admin mobile quick navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-gold/20 bg-navy/95 px-1 py-1.5 text-white backdrop-blur-md lg:hidden"
      >
        {[
          { label: 'Home', to: '/admin/dashboard', icon: LayoutDashboard },
          { label: 'Orders', to: '/admin/orders', icon: ShoppingBag },
          { label: 'Workshop', to: '/admin/production', icon: Scissors },
          { label: 'Visits', to: '/admin/appointments', icon: CalendarClock },
          { label: 'Stock', to: '/admin/inventory', icon: Package },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[10px] font-medium ${
                  isActive ? 'text-gold-light' : 'text-white/70'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <LogoutConfirmModal
        open={logoutModalOpen}
        loading={loggingOut}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
        portalLabel="the SHAPE Tailor Admin Portal"
      />
    </div>
  );
}
