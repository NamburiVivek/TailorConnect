import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  CreditCard,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Ruler,
  Search,
  Shirt,
  User,
  UserCog,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/common/BrandLogo';
import { LogoutConfirmModal } from '../components/common/LogoutConfirmModal';
import { useAuth } from '../context/AuthContext';
import { fetchPublicProducts, getDesignGallery } from '../services/catalogService';
import { fetchCustomerOrders, getCustomerOrders } from '../services/customerService';

const TOP_LINKS = [
  { label: 'Home', to: '/account', end: true },
  { label: 'Collections', to: '/account/collections' },
  { label: 'Design Gallery', to: '/account/design-gallery' },
  { label: 'Fabrics', to: '/account/fabrics' },
  { label: 'Services', to: '/account/services' },
];

const CUSTOMER_SIDEBAR = [
  { label: 'Dashboard', to: '/account', icon: LayoutDashboard, end: true },
  { label: 'My Measurements', to: '/account/measurements', icon: Ruler },
  { label: 'My Orders', to: '/account/orders', icon: Shirt },
  { label: 'Appointments', to: '/account/appointments', icon: Calendar },
  { label: 'Favourite Designs', to: '/account/favourites', icon: Heart },
  { label: 'Payments', to: '/account/payments', icon: CreditCard },
  { label: 'Profile Settings', to: '/account/settings', icon: UserCog },
];

export function CustomerLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [query, setQuery] = useState('');
  const { user, logout, isFirebaseMode } = useAuth();
  const navigate = useNavigate();
  const [liveOrders, setLiveOrders] = useState([]);
  const [liveDesigns, setLiveDesigns] = useState([]);

  useEffect(() => {
    if (!isFirebaseMode || (!searchOpen && !searchFocused)) return;
    fetchCustomerOrders().then(setLiveOrders).catch(() => {});
    fetchPublicProducts().then(setLiveDesigns).catch(() => {});
  }, [isFirebaseMode, searchOpen, searchFocused]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        const input = document.getElementById('customer-global-search');
        input?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const searchHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const sourceOrders = isFirebaseMode ? liveOrders : getCustomerOrders();
    const sourceDesigns = isFirebaseMode ? liveDesigns : getDesignGallery();
    const orders = sourceOrders
      .filter((o) => o.id.toLowerCase().includes(q) || o.garmentName.toLowerCase().includes(q))
      .map((o) => ({ id: o.id, title: `#${o.id} — ${o.garmentName}`, type: 'My Order', to: `/account/orders/${o.id}` }));
    const designs = sourceDesigns
      .filter((d) => d.title.toLowerCase().includes(q))
      .map((d) => ({ id: d.id, title: d.title, type: 'Design', to: '/account/design-gallery' }));
    return [...orders, ...designs].slice(0, 6);
  }, [query, isFirebaseMode, liveOrders, liveDesigns]);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutModalOpen(false);
      navigate('/login');
    } finally {
      setLoggingOut(false);
    }
  };

  const SidebarNav = ({ onNavigate }) => (
    <div className="flex h-full flex-col justify-between py-5">
      <div className="space-y-1 px-3">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-light/60">
          Customer Portal
        </p>
        {CUSTOMER_SIDEBAR.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'sidebar-link-active shadow-sm'
                    : 'text-white/75 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>

      <div className="border-t border-white/10 px-3 pt-4">
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            setLogoutModalOpen(true);
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white/75 transition hover:bg-white/5 hover:text-status-pending"
        >
          <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-cream text-navy">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-gold/15 bg-navy text-white">
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: Brand Logo + Search Bar */}
          <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-5">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label="Toggle customer navigation"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 lg:hidden"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link to="/account" className="shrink-0">
              <BrandLogo variant="dark" size="sm" />
            </Link>

            {/* Horizontal Search Bar (Desktop / Tablet) */}
            <div className="relative hidden max-w-xl flex-1 md:block">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-light/70" />
              <input
                id="customer-global-search"
                type="search"
                value={query}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setSearchFocused(false)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search your orders or designs..."
                className={`w-full rounded-xl border bg-navy-800/90 py-2 pl-10 pr-16 text-xs text-white placeholder:text-white/45 focus:outline-none ${
                  searchFocused ? 'border-gold-light' : 'border-white/15'
                }`}
              />
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-white/60">
                Ctrl+K
              </kbd>

              {query.trim() && searchFocused ? (
                <div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-2xl border border-gold/25 bg-navy-800 p-2 text-xs shadow-elevated">
                  {searchHits.length === 0 ? (
                    <p className="px-3 py-2 text-white/60">No matching orders or designs.</p>
                  ) : (
                    searchHits.map((hit) => (
                      <button
                        key={`${hit.type}-${hit.id}`}
                        type="button"
                        onMouseDown={() => {
                          setQuery('');
                          navigate(hit.to);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-white/10"
                      >
                        <span className="font-medium text-white">{hit.title}</span>
                        <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-semibold text-gold-light">
                          {hit.type}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              ) : null}
            </div>
          </div>

          {/* Right: Navigation Links + Actions */}
          <div className="flex shrink-0 items-center gap-4 lg:gap-5">
            <nav className="hidden shrink-0 items-center gap-5 lg:flex">
              {TOP_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    `relative whitespace-nowrap py-1 text-sm font-medium transition ${
                      isActive
                        ? 'text-gold-light after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-gold-light'
                        : 'text-white/75 hover:text-gold-light'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search orders and designs"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-gold-light md:hidden"
              >
                <Search className="h-4 w-4" />
              </button>
              <Link
                to="/account/notifications"
                aria-label="Notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-gold-light"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-gold-light" />
              </Link>
              <Link
                to="/account/settings"
                className="flex items-center gap-2 rounded-full border border-white/15 bg-navy-800 px-3 py-1.5 text-xs font-medium text-white/90 hover:border-gold/40"
              >
                <User className="h-3.5 w-3.5 text-gold-light" />
                <span className="hidden sm:inline">{user?.name || 'Customer'}</span>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-gold/10 bg-navy lg:sticky lg:top-16 lg:block lg:h-[calc(100vh-4rem)] lg:overflow-y-auto">
          <SidebarNav />
        </aside>

        {/* Mobile Drawer Sidebar */}
        {sidebarOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-navy/60 backdrop-blur-sm"
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-64 flex-col overflow-y-auto bg-navy shadow-elevated">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
                <BrandLogo variant="dark" size="sm" />
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="rounded-lg p-1 text-white/70 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1">
                <SidebarNav onNavigate={() => setSidebarOpen(false)} />
              </div>
            </aside>
          </div>
        ) : null}

        {/* Warm Cream Main Content */}
        <main className="flex-1 overflow-x-hidden p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Quick-Nav */}
      <nav
        aria-label="Customer mobile quick navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-gold/20 bg-navy/95 px-1 py-1.5 text-white backdrop-blur-md lg:hidden"
      >
        {[
          { label: 'Home', to: '/account', icon: LayoutDashboard, end: true },
          { label: 'Measure', to: '/account/measurements', icon: Ruler },
          { label: 'Orders', to: '/account/orders', icon: Shirt },
          { label: 'Visits', to: '/account/appointments', icon: Calendar },
          { label: 'Pay', to: '/account/payments', icon: CreditCard },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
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

      {searchOpen ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-navy/75 p-4 pt-20 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-gold/30 bg-cream-light p-5 shadow-elevated">
            <div className="flex items-center gap-3 border-b border-sand pb-3">
              <Search className="h-4 w-4 text-bronze" />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search your orders (e.g., TS2026) or designs..."
                className="flex-1 bg-transparent text-sm text-navy placeholder:text-navy/45 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setQuery('');
                }}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 max-h-64 overflow-y-auto divide-y divide-sand/60">
              {!query.trim() ? (
                <p className="py-4 text-center text-xs text-navy/60">
                  Type an order ID, garment name, or design style.
                </p>
              ) : searchHits.length === 0 ? (
                <p className="py-4 text-center text-xs text-navy/60">No matching records.</p>
              ) : (
                searchHits.map((hit) => (
                  <button
                    key={`${hit.type}-${hit.id}`}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setQuery('');
                      navigate(hit.to);
                    }}
                    className="flex w-full items-center justify-between py-2.5 text-left text-xs hover:text-bronze"
                  >
                    <span className="font-semibold text-navy">{hit.title}</span>
                    <span className="rounded-full border border-sand bg-white px-2.5 py-0.5 text-[10px] font-semibold text-bronze">
                      {hit.type}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}

      <LogoutConfirmModal
        open={logoutModalOpen}
        loading={loggingOut}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
        portalLabel="the SHAPE Customer Portal"
      />
    </div>
  );
}
