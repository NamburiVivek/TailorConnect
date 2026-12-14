import { useState } from 'react';
import { Calendar, Menu, Search, User, X } from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/common/BrandLogo';
import { Button } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { BRAND } from '../constants/tailoring';

const PUBLIC_NAV = [
  { label: 'Home', to: '/' },
  { label: 'Collections', to: '/collections' },
  { label: 'Design Gallery', to: '/design-gallery' },
  { label: 'Fabrics', to: '/fabrics' },
  { label: 'Services', to: '/services' },
  { label: 'Design System', to: '/design-system' },
];

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, role } = useAuth();
  const navigate = useNavigate();

  const accountTarget = isAuthenticated
    ? role === 'admin'
      ? '/admin/dashboard'
      : '/account'
    : '/login';

  return (
    <div className="flex min-h-screen flex-col bg-cream text-navy">
      {/* Top Midnight Navy Navigation */}
      <header className="sticky top-0 z-40 border-b border-gold/15 bg-navy text-white">
        <div className="mx-auto flex min-h-[4.5rem] max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0">
            <BrandLogo variant="dark" size="md" />
          </Link>

          <nav className="hidden items-center gap-6 lg:flex" aria-label="Main navigation">
            {PUBLIC_NAV.map((item) => (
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
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/design-gallery')}
              aria-label="Search designs"
              className="hidden h-9 w-9 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-gold-light sm:inline-flex"
            >
              <Search className="h-4 w-4" />
            </button>

            <Link
              to={accountTarget}
              aria-label="Account portal"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/80 transition hover:bg-white/10 hover:text-gold-light"
            >
              <User className="h-4 w-4" />
            </Link>

            <Button
              variant="gold"
              size="sm"
              className="hidden sm:inline-flex"
              onClick={() => navigate(isAuthenticated && role === 'customer' ? '/account/appointments/book' : '/register')}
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
            <div className="flex flex-col gap-2">
              {PUBLIC_NAV.map((item) => (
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
              ))}
              <div className="mt-2 flex flex-wrap gap-2 border-t border-white/10 pt-3">
                <Button
                  variant="gold"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/register');
                  }}
                >
                  <Calendar className="h-4 w-4" />
                  Book Appointment
                </Button>
                <Button
                  variant="darkOutline"
                  size="sm"
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/admin/login');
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

          <div className="text-xs space-y-2">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-gold-light">
              Studio Contact
            </h3>
            <p className="text-white/75">{BRAND.address}</p>
            <p className="text-white/75">{BRAND.phone}</p>
            <p className="text-white/75">{BRAND.supportEmail}</p>
          </div>

          <div className="text-xs space-y-2">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-gold-light">
              Quick Links
            </h3>
            <ul className="space-y-1.5">
              <li><Link to="/collections" className="hover:text-gold-light">Collections</Link></li>
              <li><Link to="/design-gallery" className="hover:text-gold-light">Design Gallery</Link></li>
              <li><Link to="/fabrics" className="hover:text-gold-light">Fabrics</Link></li>
              <li><Link to="/services" className="hover:text-gold-light">Services</Link></li>
            </ul>
          </div>

          <div className="text-xs space-y-2">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-gold-light">
              Portals
            </h3>
            <ul className="space-y-1.5">
              <li><Link to="/login" className="hover:text-gold-light">Customer Login</Link></li>
              <li><Link to="/register" className="hover:text-gold-light">Create Customer Account</Link></li>
              <li><Link to="/admin/login" className="hover:text-gold-light">Tailor Admin Login</Link></li>
              <li><Link to="/design-system" className="hover:text-gold-light">Phase 1 Design System</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/50 sm:px-6 lg:px-8">
          © {new Date().getFullYear()} {BRAND.name} ({BRAND.tagline}). All rights reserved.
        </div>
      </footer>
    </div>
  );
}
