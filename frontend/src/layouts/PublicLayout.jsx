import { useEffect, useMemo, useState } from 'react';
import { Calendar, ChevronDown, Menu, Search, ShieldCheck, User, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/common/BrandLogo';
import { LogoutConfirmModal } from '../components/common/LogoutConfirmModal';
import { Button } from '../components/ui';
import { BRAND } from '../constants/tailoring';
import { useAuth } from '../context/AuthContext';
import {
  fetchPublicCategories,
  fetchPublicFabrics,
  fetchPublicProducts,
  getCollections,
  getDesignGallery,
  getFabrics,
} from '../services/catalogService';

const PUBLIC_NAV = [
  { label: 'Home', to: '/' },
  { label: 'Collections', to: '/collections' },
  { label: 'Design Gallery', to: '/design-gallery' },
  { label: 'Fabrics', to: '/fabrics' },
  { label: 'Services', to: '/services' },
  { label: 'About', hash: '#about' },
  { label: 'Reviews', hash: '#reviews' },
];

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [portalMenuOpen, setPortalMenuOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const { isAuthenticated, role, user, isFirebaseMode, loginAsCustomer, loginAsAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isCustomer = isAuthenticated && role === 'customer';
  const navItems = useMemo(
    () =>
      PUBLIC_NAV.map((item) => {
        if (!isCustomer || !item.to || item.to === '/') return item;
        return { ...item, to: `/account${item.to}` };
      }),
    [isCustomer]
  );
  const [liveCols, setLiveCols] = useState([]);
  const [liveDesigns, setLiveDesigns] = useState([]);
  const [liveFabrics, setLiveFabrics] = useState([]);

  useEffect(() => {
    if (!isFirebaseMode || !searchOpen) return;
    fetchPublicCategories().then(setLiveCols).catch(() => {});
    fetchPublicProducts().then(setLiveDesigns).catch(() => {});
    fetchPublicFabrics().then(setLiveFabrics).catch(() => {});
  }, [isFirebaseMode, searchOpen]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const sourceCols = isFirebaseMode ? liveCols : getCollections();
    const sourceDesigns = isFirebaseMode ? liveDesigns : getDesignGallery();
    const sourceFabrics = isFirebaseMode ? liveFabrics : getFabrics();
    const cols = sourceCols
      .filter((c) => c.name.toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q))
      .map((c) => ({
        id: c.id,
        title: c.name,
        type: 'Collection',
        to: isCustomer ? '/account/collections' : '/collections',
      }));
    const designs = sourceDesigns
      .filter((d) => d.title.toLowerCase().includes(q) || (d.fabric || '').toLowerCase().includes(q))
      .map((d) => ({
        id: d.id,
        title: d.title,
        type: 'Design',
        to: isCustomer ? '/account/design-gallery' : '/design-gallery',
      }));
    const fabrics = sourceFabrics
      .filter((f) => f.name.toLowerCase().includes(q) || (f.material || '').toLowerCase().includes(q))
      .map((f) => ({
        id: f.id,
        title: f.name,
        type: 'Fabric',
        to: isCustomer ? '/account/fabrics' : '/fabrics',
      }));
    return [...designs, ...cols, ...fabrics].slice(0, 7);
  }, [searchQuery, isFirebaseMode, liveCols, liveDesigns, liveFabrics, isCustomer]);

  const handleHashLink = (hash) => {
    setMobileOpen(false);
    if (location.pathname === '/') {
      document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/');
      setTimeout(() => {
        document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    }
  };

  const handleBookClick = () => {
    setMobileOpen(false);
    if (isAuthenticated && role === 'customer') {
      navigate('/account/appointments/book');
    } else if (isAuthenticated && role === 'admin') {
      navigate('/admin/appointments');
    } else {
      navigate('/register');
    }
  };

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-cream text-navy">
      {/* Top Midnight Navy Navigation */}
      <header className="sticky top-0 z-40 border-b border-gold/15 bg-navy/95 text-white backdrop-blur-md">
        <div className="mx-auto flex min-h-[4.5rem] max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0">
            <BrandLogo variant="dark" size="md" />
          </Link>

          <nav className="hidden items-center gap-6 lg:flex" aria-label="Main navigation">
            {navItems.map((item) =>
              item.hash ? (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleHashLink(item.hash)}
                  className="py-1 text-sm font-medium text-white/80 transition-colors hover:text-gold-light"
                >
                  {item.label}
                </button>
              ) : (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `relative py-1 text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-gold-light after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-gold-light'
                        : 'text-white/80 hover:text-gold-light'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              )
            )}
          </nav>

          <div className="relative flex items-center gap-2">
            {/* Live Search Modal Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search collections, designs, and fabrics"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-gold-light"
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Account & Portal Switcher Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setPortalMenuOpen((p) => !p)}
                aria-label="Account and portal menu"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-navy-800/80 px-2.5 text-xs font-medium text-white/85 transition hover:border-gold/50 hover:text-gold-light"
              >
                <User className="h-4 w-4 text-gold-light" />
                <span className="hidden xl:inline">
                  {isAuthenticated ? user?.name?.split(' ')[0] : 'Account'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              </button>

              {portalMenuOpen ? (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setPortalMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-20 mt-2 w-60 rounded-2xl border border-gold/25 bg-navy-800 p-2 text-xs text-white shadow-elevated">
                    {isAuthenticated ? (
                      <>
                        <div className="border-b border-white/10 px-3 py-2">
                          <p className="font-semibold text-gold-light">{user?.name}</p>
                          <p className="text-[11px] capitalize text-white/60">{role} Portal</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setPortalMenuOpen(false);
                            navigate(role === 'admin' ? '/admin/dashboard' : '/account');
                          }}
                          className="mt-1 flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-white/10"
                        >
                          <span>Open My Dashboard</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setPortalMenuOpen(false);
                            navigate('/login');
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-white/10"
                        >
                          <span>Customer Login</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPortalMenuOpen(false);
                            navigate('/register');
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-white/10"
                        >
                          <span>Create Account</span>
                        </button>
                      </>
                    )}
                    <div className="my-1 border-t border-white/10" />
                    {!isFirebaseMode ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setPortalMenuOpen(false);
                            loginAsCustomer();
                            navigate('/account');
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-gold-light hover:bg-white/10"
                        >
                          <span>Enter Customer Portal</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPortalMenuOpen(false);
                            loginAsAdmin();
                            navigate('/admin/dashboard');
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-white/10"
                        >
                          <ShieldCheck className="h-3.5 w-3.5 text-gold-light" />
                          <span>Enter Tailor Admin Portal</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setPortalMenuOpen(false);
                          navigate('/admin/login');
                        }}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left hover:bg-white/10"
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-gold-light" />
                        <span>Tailor Admin Login</span>
                      </button>
                    )}
                    {isAuthenticated ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPortalMenuOpen(false);
                          setLogoutModalOpen(true);
                        }}
                        className="mt-1 flex w-full rounded-xl px-3 py-2 text-left text-status-pending hover:bg-white/10"
                      >
                        Sign Out
                      </button>
                    ) : null}
                  </div>
                </>
              ) : null}
            </div>

            <Button
              variant="gold"
              size="sm"
              className="hidden sm:inline-flex"
              onClick={handleBookClick}
            >
              <Calendar className="h-4 w-4" />
              Book Appointment
            </Button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/85 hover:bg-white/10 lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen ? (
          <div className="border-t border-white/10 bg-navy-800 px-4 py-4 lg:hidden">
            <div className="flex flex-col gap-1.5">
              {navItems.map((item) =>
                item.hash ? (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleHashLink(item.hash)}
                    className="rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-white/80 hover:bg-white/5 hover:text-white"
                  >
                    {item.label}
                  </button>
                ) : (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                        isActive
                          ? 'sidebar-link-active'
                          : 'text-white/80 hover:bg-white/5 hover:text-white'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                )
              )}
              <div className="mt-2 flex flex-wrap gap-2 border-t border-white/10 pt-3">
                <Button
                  variant="gold"
                  size="sm"
                  className="flex-1"
                  onClick={handleBookClick}
                >
                  <Calendar className="h-4 w-4" />
                  Book Appointment
                </Button>
                <Button
                  variant="darkOutline"
                  size="sm"
                  onClick={() => {
                    setMobileOpen(false);
                    if (isFirebaseMode) {
                      navigate('/admin/login');
                    } else {
                      loginAsAdmin();
                      navigate('/admin/dashboard');
                    }
                  }}
                >
                  Admin Portal
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </header>

      {/* Main Public Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Dark Navy Footer */}
      <footer className="border-t border-gold/15 bg-navy text-white/80">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div>
            <BrandLogo variant="dark" size="md" />
            <p className="mt-4 text-xs leading-relaxed text-white/65">
              {BRAND.description}
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-gold-light">
              Studio Contact
            </h3>
            <p className="text-white/75">{BRAND.address}</p>
            <p className="text-white/75">{BRAND.phone}</p>
            <p className="text-white/75">{BRAND.supportEmail}</p>
          </div>

          <div className="space-y-2 text-xs">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-gold-light">
              Quick Links
            </h3>
            <ul className="space-y-1.5">
              <li><Link to="/collections" className="hover:text-gold-light">Collections</Link></li>
              <li><Link to="/design-gallery" className="hover:text-gold-light">Design Gallery</Link></li>
              <li><Link to="/fabrics" className="hover:text-gold-light">Fabrics</Link></li>
              <li><Link to="/services" className="hover:text-gold-light">Services</Link></li>
              <li><Link to="/contact" className="hover:text-gold-light">Contact Studio</Link></li>
              <li><Link to="/privacy" className="hover:text-gold-light">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-gold-light">Terms &amp; Conditions</Link></li>
            </ul>
          </div>

          <div className="space-y-2 text-xs">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-gold-light">
              Portals
            </h3>
            <ul className="space-y-1.5">
              <li><Link to="/login" className="hover:text-gold-light">Customer Login</Link></li>
              <li><Link to="/register" className="hover:text-gold-light">Create Customer Account</Link></li>
              <li><Link to="/admin/login" className="hover:text-gold-light">Tailor Admin Login</Link></li>
              <li><Link to="/design-system" className="hover:text-gold-light">Design System</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/50 sm:px-6 lg:px-8">
          © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
        </div>
      </footer>

      {/* Global Search Modal */}
      {searchOpen ? (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-navy/75 p-4 pt-20 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-2xl border border-gold/30 bg-cream-light p-5 shadow-elevated">
            <div className="flex items-center gap-3 border-b border-sand pb-3">
              <Search className="h-4 w-4 text-bronze" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search bespoke suits, shirts, lehengas, or fabrics..."
                className="flex-1 bg-transparent text-sm text-navy placeholder:text-navy/45 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 max-h-72 overflow-y-auto">
              {!searchQuery.trim() ? (
                <div className="flex flex-wrap gap-2 py-2 text-xs">
                  {['Suits', 'Shirt', 'Lehenga', 'Wool', 'Silk', 'Linen'].map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSearchQuery(tag)}
                      className="rounded-full border border-sand bg-white px-3 py-1 font-medium text-navy hover:border-bronze"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              ) : searchResults.length === 0 ? (
                <p className="py-6 text-center text-xs text-navy/60">
                  No matches found for &ldquo;{searchQuery}&rdquo;.
                </p>
              ) : (
                <div className="divide-y divide-sand/60">
                  {searchResults.map((res) => (
                    <button
                      key={`${res.type}-${res.id}`}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                        navigate(res.to);
                      }}
                      className="flex w-full items-center justify-between py-2.5 text-left text-xs hover:text-bronze"
                    >
                      <span className="font-semibold text-navy">{res.title}</span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-bronze border border-sand">
                        {res.type}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      <LogoutConfirmModal
        open={logoutModalOpen}
        loading={loggingOut}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={async () => {
          setLoggingOut(true);
          try {
            await logout();
            setLogoutModalOpen(false);
          } finally {
            setLoggingOut(false);
          }
        }}
      />
    </div>
  );
}
