import { Calendar, Heart, Lock, Mail, Ruler, ShieldCheck, ShoppingBag, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../../components/common/BrandLogo';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

const REGISTER_BENEFITS = [
  { icon: ShoppingBag, text: 'Place and track your custom orders' },
  { icon: Ruler, text: 'Save your body measurements & history' },
  { icon: Calendar, text: 'Book and manage studio appointments' },
  { icon: Heart, text: 'Save favourite designs & fabrics' },
];

export function LoginPage() {
  const { loginAsCustomer } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    loginAsCustomer();
    navigate('/account');
  };

  return (
    <div className="bg-navy py-12 text-white sm:py-16">
      <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-6">
          <Eyebrow light>Member Portal</Eyebrow>
          <h1 className="font-serif text-4xl font-semibold leading-tight">
            Welcome Back to Your <span className="text-gold-light">SHAPE</span> Wardrobe
          </h1>
          <p className="text-sm leading-relaxed text-white/75">
            Sign in to view your saved measurements, track garments in production, reschedule
            fittings, and manage invoices.
          </p>
          <div className="space-y-3 pt-2">
            {REGISTER_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.text} className="flex items-center gap-3 text-sm text-white/85">
                  <Icon className="h-4 w-4 text-gold-light" />
                  <span>{item.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6">
          <Card className="bg-cream-light text-navy">
            <div className="text-center">
              <Eyebrow>Customer Access</Eyebrow>
              <h2 className="mt-2 font-serif text-2xl font-semibold">Sign In</h2>
              <p className="mt-1 text-xs text-navy/60">
                Phase 1 demo login — enters the Customer Portal shell.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input label="Email Address" type="email" placeholder="arjun@example.com" icon={Mail} />
              <Input label="Password" type="password" placeholder="••••••••" icon={Lock} />
              <Button type="submit" variant="primary" className="w-full">
                Sign In to Customer Portal
              </Button>
            </form>

            <p className="mt-5 text-center text-xs text-navy/70">
              New to SHAPE?{' '}
              <Link to="/register" className="font-semibold text-bronze underline">
                Create an Account
              </Link>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { loginAsCustomer } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    loginAsCustomer();
    navigate('/account');
  };

  return (
    <div className="bg-navy py-12 text-white sm:py-16">
      <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-6">
          <Eyebrow light>Join Our Studio</Eyebrow>
          <h1 className="font-serif text-4xl font-semibold leading-tight">
            Create Your <span className="text-gold-light">SHAPE</span> Account
          </h1>
          <p className="text-sm leading-relaxed text-white/75">
            Get a personalised tailoring experience, track your orders, manage measurements, and
            curate your style preferences.
          </p>
          <div className="space-y-3 pt-2">
            {REGISTER_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.text} className="flex items-center gap-3 text-sm text-white/85">
                  <Icon className="h-4 w-4 text-gold-light" />
                  <span>{item.text}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6">
          <Card className="bg-cream-light text-navy">
            <div className="text-center">
              <Eyebrow>Create Account</Eyebrow>
              <h2 className="mt-2 font-serif text-2xl font-semibold">Sign Up</h2>
              <p className="mt-1 text-xs text-navy/60">
                Start your bespoke tailoring journey with us.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <Input label="Full Name" placeholder="Full Name" icon={User} />
              <Input label="Email Address" type="email" placeholder="Email Address" icon={Mail} />
              <Input label="Password" type="password" placeholder="Password" icon={Lock} />
              <Input label="Confirm Password" type="password" placeholder="Confirm Password" icon={Lock} />
              <Button type="submit" variant="primary" className="w-full">
                Create Account
              </Button>
            </form>

            <p className="mt-5 text-center text-xs text-navy/70">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-bronze underline">
                Login Here
              </Link>
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function AdminLoginPage() {
  const { loginAsAdmin } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    loginAsAdmin();
    navigate('/admin/dashboard');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <BrandLogo variant="dark" size="lg" badge="Admin" />
        </div>

        <Card className="bg-cream-light">
          <div className="flex items-center gap-2 text-bronze">
            <ShieldCheck className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-widest">
              Private Tailor Access
            </span>
          </div>
          <h1 className="mt-2 font-serif text-2xl font-semibold text-navy">Admin Portal Login</h1>
          <p className="mt-1 text-xs text-navy/60">
            Admin accounts are provisioned privately in Firebase. Phase 1 opens the Admin shell.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <Input label="Admin Email" type="email" placeholder="admin@shape-tailoring.example" icon={Mail} />
            <Input label="Password" type="password" placeholder="••••••••" icon={Lock} />
            <Button type="submit" variant="primary" className="w-full">
              Enter Tailor Admin Portal
            </Button>
          </form>

          <div className="mt-5 border-t border-sand/70 pt-4 text-center text-xs">
            <Link to="/" className="font-medium text-bronze hover:underline">
              ← Return to Public Storefront
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
