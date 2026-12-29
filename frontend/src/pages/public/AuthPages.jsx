import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Eye,
  EyeOff,
  Heart,
  Info,
  Lock,
  Mail,
  Phone,
  Ruler,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../../components/common/BrandLogo';
import { Button, Card, Eyebrow, Input } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';

const REGISTER_BENEFITS = [
  { icon: ShoppingBag, text: 'Place and track your custom orders' },
  { icon: Ruler, text: 'Save your measurements & history' },
  { icon: Calendar, text: 'Book and manage appointments' },
  { icon: Heart, text: 'Save favourite designs & fabrics' },
];

const PREFERRED_STYLES = [
  { id: 'Formal', label: 'Formal', swatch: 'from-[#071D2E] to-[#123650]' },
  { id: 'Business', label: 'Business', swatch: 'from-[#3A414A] to-[#56606B]' },
  { id: 'Casual', label: 'Casual', swatch: 'from-[#1D2D3D] to-[#324B63]' },
  { id: 'Traditional', label: 'Traditional', swatch: 'from-[#91785A] to-[#6E563C]' },
  { id: 'Wedding', label: 'Wedding', swatch: 'from-[#5D1928] to-[#87293D]' },
];

const GARMENT_INTERESTS = [
  'Shirts',
  'Trousers',
  'Suits',
  'Blazers',
  'Waistcoats',
  'Kurtas & Kurtis',
  'Sherwanis',
  'Lehengas & Sarees',
  'Gowns & Dresses',
  'Others',
];

const FIT_CHOICES = [
  { id: 'Regular Fit', label: 'Regular Fit', note: 'Balanced tailored drape' },
  { id: 'Slim Fit', label: 'Slim Fit', note: 'Contoured modern silhouette' },
  { id: 'Relaxed Fit', label: 'Relaxed Fit', note: 'Easy breathing room' },
];

const FABRIC_CHOICES = [
  { id: 'Cotton', label: 'Cotton', color: '#1E3A5F' },
  { id: 'Linen', label: 'Linen', color: '#D7C3A5' },
  { id: 'Wool', label: 'Wool', color: '#394048' },
  { id: 'Silk', label: 'Silk', color: '#6E1E2E' },
  { id: 'Velvet / Others', label: 'Others', color: '#45503B' },
];

const COLOUR_SWATCHES = [
  { id: 'Midnight Navy', hex: '#091E33' },
  { id: 'Charcoal Black', hex: '#14171A' },
  { id: 'Slate Grey', hex: '#889099' },
  { id: 'Warm Ivory', hex: '#F3EFE9' },
  { id: 'Burgundy', hex: '#681523' },
  { id: 'Forest Green', hex: '#154430' },
  { id: 'Royal Blue', hex: '#1E458E' },
];

const FULL_MEASUREMENT_GUIDE = [
  { name: 'Height & Weight', tip: 'Stand upright barefoot against a wall; enter natural standing height and weight.' },
  { name: 'Chest', tip: 'Measure horizontally around the fullest part of your chest under the arms, keeping one finger of ease.' },
  { name: 'Waist', tip: 'Measure around your natural waistline (just above the navel) without holding your breath.' },
  { name: 'Hips', tip: 'Stand with feet together and measure around the widest part of the seat/hips.' },
  { name: 'Shoulder', tip: 'Measure across the upper back from the tip of one shoulder bone to the other.' },
  { name: 'Sleeve Length', tip: 'Measure from the shoulder tip down a slightly bent arm to the wrist bone.' },
  { name: 'Neck', tip: 'Wrap the tape comfortably around the base of the neck with room for two fingers.' },
];

function RegistrationStepper({ currentStep }) {
  const steps = [
    { num: 1, title: 'Create Account' },
    { num: 2, title: 'Measurements', optional: true },
    { num: 3, title: 'Style Preferences' },
  ];

  return (
    <div className="mx-auto flex max-w-2xl items-center justify-between">
      {steps.map((step, index) => {
        const isDone = currentStep > step.num;
        const isActive = currentStep === step.num;
        return (
          <div key={step.num} className="flex flex-1 items-center last:flex-none">
            <div className="flex flex-col items-center text-center">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-semibold transition ${
                  isDone
                    ? 'border-gold bg-gold-soft text-white'
                    : isActive
                      ? 'border-bronze bg-bronze text-white ring-4 ring-gold/25'
                      : 'border-sand bg-white text-navy/50'
                }`}
              >
                {isDone ? <Check className="h-4 w-4" strokeWidth={2.5} /> : step.num}
              </div>
              <span
                className={`mt-2 text-[11px] font-semibold sm:text-xs ${
                  isActive || isDone ? 'text-navy' : 'text-navy/50'
                }`}
              >
                {step.title}
              </span>
              {step.optional ? (
                <span className="text-[10px] font-medium text-bronze">(Optional)</span>
              ) : null}
            </div>
            {index < steps.length - 1 ? (
              <div
                className={`mx-1.5 -mt-5 h-0.5 flex-1 sm:mx-3 ${
                  currentStep > step.num ? 'bg-gold' : 'bg-sand'
                }`}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function LoginPage() {
  const {
    loginWithEmail,
    initiateLoginOtp,
    verifyAndCompleteLoginOtp,
    sendPasswordReset,
    isFirebaseMode,
  } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginInfo, setLoginInfo] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [resetMode, setResetMode] = useState(null); // null | 'forgot' | 'reset' | 'done'
  const [resetEmail, setResetEmail] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmNewPass, setConfirmNewPass] = useState('');
  const [resetErr, setResetErr] = useState('');

  useEffect(() => {
    if (otpCooldown <= 0) return undefined;
    const t = setTimeout(() => setOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [otpCooldown]);

  const handleSendLoginOtp = async () => {
    setLoginError('');
    setLoginInfo('');
    if (!email.trim() || !password) {
      setLoginError('Please enter your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await initiateLoginOtp(email, password, { portal: 'customer', remember: true });
      if (res?.demoMode) {
        navigate('/account');
        return;
      }
      setOtpStep(true);
      setOtpCooldown(res?.cooldownSeconds || 30);
      setLoginInfo(`A 6-digit login OTP has been sent to ${email.trim()}.`);
    } catch (err) {
      setLoginError(err.message || 'Sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginInfo('');
    if (isFirebaseMode && (!email.trim() || !password)) {
      setLoginError('Please enter your email and password.');
      return;
    }
    if (!isFirebaseMode) {
      setSubmitting(true);
      try {
        await loginWithEmail(email, password, { portal: 'customer', remember: true });
        navigate('/account');
      } catch (err) {
        setLoginError(err.message || 'Sign in failed.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!otpStep) {
      await handleSendLoginOtp();
      return;
    }

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setLoginError('Please enter the 6-digit login OTP sent to your email.');
      return;
    }
    setSubmitting(true);
    try {
      await verifyAndCompleteLoginOtp({
        email,
        password,
        otp: otpCode,
        portal: 'customer',
        remember: true,
      });
      navigate('/account');
    } catch (err) {
      setLoginError(err.message || 'Invalid OTP code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      setResetErr('Please enter your registered email address.');
      return;
    }
    setResetErr('');
    if (isFirebaseMode) {
      try {
        await sendPasswordReset(resetEmail);
        setResetMode('done');
      } catch (err) {
        setResetErr(err.message || 'Could not send reset email.');
      }
      return;
    }
    setResetMode('reset');
  };

  const handleResetSubmit = (e) => {
    e.preventDefault();
    if (newPass.length < 6) {
      setResetErr('New password must be at least 6 characters.');
      return;
    }
    if (newPass !== confirmNewPass) {
      setResetErr('Passwords do not match.');
      return;
    }
    setResetErr('');
    setResetMode('done');
  };

  return (
    <div className="bg-navy py-12 text-white sm:py-16">
      <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-6">
          <Eyebrow light>Member Portal</Eyebrow>
          <h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl">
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
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-gold/30 bg-navy-800 text-gold-light">
                    <Icon className="h-4 w-4" />
                  </div>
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
              <h2 className="mt-2 font-serif text-3xl font-semibold">Sign In</h2>
              <p className="mt-1 text-xs text-navy/60">
                Access your bespoke tailoring dashboard and saved measurements.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {loginError ? (
                <div className="rounded-xl border border-[#E6B3B3] bg-status-cancelled px-3.5 py-2.5 text-xs font-medium text-status-cancelled-text">
                  {loginError}
                </div>
              ) : null}

              {loginInfo ? (
                <div className="rounded-xl border border-[#9FD0B0] bg-status-completed px-3.5 py-2.5 text-xs font-medium text-status-completed-text">
                  {loginInfo}
                </div>
              ) : null}

              <Input
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (otpStep) {
                    setOtpStep(false);
                    setOtpCode('');
                    setLoginInfo('');
                  }
                }}
                placeholder="name@example.com"
                icon={Mail}
              />

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-navy/80">Password</span>
                <div className="relative flex items-center">
                  <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-bronze/80" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-sand bg-cream-light/60 py-2.5 pl-10 pr-10 text-sm text-navy placeholder:text-navy/40 focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/25"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 text-navy/50 hover:text-navy"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              {isFirebaseMode && otpStep ? (
                <div className="space-y-3 rounded-xl border border-gold/50 bg-gold-pale/40 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy">
                      <ShieldCheck className="h-4 w-4 text-bronze" /> Login OTP Verification
                    </span>
                    <button
                      type="button"
                      disabled={otpCooldown > 0 || submitting}
                      onClick={handleSendLoginOtp}
                      className="text-xs font-semibold text-bronze underline disabled:opacity-50"
                    >
                      {otpCooldown > 0 ? `Resend in ${otpCooldown}s` : 'Resend OTP'}
                    </button>
                  </div>
                  <Input
                    label="6-Digit Verification OTP"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit OTP"
                  />
                </div>
              ) : null}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setResetErr('');
                    setResetMode('forgot');
                  }}
                  className="text-xs font-semibold text-bronze hover:underline"
                >
                  Forgot your password?
                </button>
              </div>

              <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
                {submitting
                  ? otpStep
                    ? 'Verifying OTP & Signing In...'
                    : 'Sending Verification OTP...'
                  : isFirebaseMode
                    ? otpStep
                      ? 'Verify OTP & Sign In'
                      : 'Sign In & Send OTP'
                    : 'Sign In to Customer Portal'}
                <ArrowRight className="h-4 w-4" />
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

      {/* Customer Forgot / Reset Password Modal */}
      {resetMode ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-cream-light p-6 text-navy shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <h3 className="font-serif text-2xl font-semibold">
                {resetMode === 'forgot'
                  ? 'Reset Password'
                  : resetMode === 'reset'
                    ? 'Set New Password'
                    : 'Password Updated'}
              </h3>
              <button
                type="button"
                onClick={() => setResetMode(null)}
                className="rounded-lg p-1 text-navy/60 hover:bg-cream-card"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {resetErr ? (
              <div className="mt-3 rounded-xl border border-[#E6B3B3] bg-status-cancelled px-3 py-2 text-xs text-status-cancelled-text">
                {resetErr}
              </div>
            ) : null}

            {resetMode === 'forgot' ? (
              <form onSubmit={handleForgotSubmit} className="mt-4 space-y-4">
                <p className="text-xs text-navy/70">
                  Enter your account email to receive a verification link and reset your password.
                </p>
                <Input
                  label="Email Address"
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="name@example.com"
                  icon={Mail}
                  required
                />
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setResetMode(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="sm">
                    Send Reset Link
                  </Button>
                </div>
              </form>
            ) : null}

            {resetMode === 'reset' ? (
              <form onSubmit={handleResetSubmit} className="mt-4 space-y-4">
                <p className="text-xs text-navy/70">
                  Verified reset request for <strong>{resetEmail}</strong>. Choose your new password.
                </p>
                <Input
                  label="New Password"
                  type="password"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="Min 6 characters"
                  icon={Lock}
                  required
                />
                <Input
                  label="Confirm New Password"
                  type="password"
                  value={confirmNewPass}
                  onChange={(e) => setConfirmNewPass(e.target.value)}
                  placeholder="Re-enter password"
                  icon={Lock}
                  required
                />
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setResetMode('forgot')}>
                    Back
                  </Button>
                  <Button type="submit" variant="primary" size="sm">
                    Update Password
                  </Button>
                </div>
              </form>
            ) : null}

            {resetMode === 'done' ? (
              <div className="mt-4 space-y-4 text-xs">
                <p className="rounded-xl border border-[#9FD0B0] bg-status-completed p-3 font-medium text-status-completed-text">
                  {isFirebaseMode
                    ? `Password reset email sent to ${resetEmail}. Check your inbox and follow the link to set a new password.`
                    : `Password updated for ${resetEmail}. You can now sign in with your new password.`}
                </p>
                <div className="flex justify-end">
                  <Button variant="primary" size="sm" onClick={() => setResetMode(null)}>
                    Back to Sign In
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function RegisterPage() {
  const {
    registerCustomer,
    sendRegistrationOtp,
    verifyRegistrationOtp,
    isFirebaseMode,
  } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpVerificationToken, setOtpVerificationToken] = useState('');
  const [otpVerifiedEmail, setOtpVerifiedEmail] = useState('');

  // Step 1 state
  const [account, setAccount] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    agreed: true,
  });

  useEffect(() => {
    if (otpCooldown <= 0) return undefined;
    const t = setTimeout(() => setOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [otpCooldown]);

  // Step 2 state
  const [unit, setUnit] = useState('cm');
  const [measurements, setMeasurements] = useState({
    height: '',
    weight: '',
    chest: '',
    waist: '',
    hips: '',
    shoulder: '',
    sleeveLength: '',
    neck: '',
  });
  const [skippedMeasurements, setSkippedMeasurements] = useState(false);

  // Step 3 state
  const [styles, setStyles] = useState(['Formal']);
  const [garments, setGarments] = useState(['Shirts', 'Suits']);
  const [fit, setFit] = useState('Regular Fit');
  const [fabrics, setFabrics] = useState(['Cotton']);
  const [colours, setColours] = useState(['Midnight Navy']);

  const toggleMulti = (setter, value) => {
    setter((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const validateStep1Fields = () => {
    if (!account.fullName.trim() || !account.email.trim()) {
      setErrorMsg('Please enter your full name and email address.');
      return false;
    }
    const phoneDigits = account.phone.replace(/\D/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      setErrorMsg('Please enter a valid contact number (10–15 digits).');
      return false;
    }
    if (account.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return false;
    }
    if (account.password !== account.confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return false;
    }
    if (!account.agreed) {
      setErrorMsg('Please agree to the Terms & Conditions and Privacy Policy.');
      return false;
    }
    return true;
  };

  const handleSendOtp = async () => {
    setErrorMsg('');
    setInfoMsg('');
    if (!validateStep1Fields()) return;
    setOtpSending(true);
    try {
      const res = await sendRegistrationOtp({
        fullName: account.fullName,
        email: account.email,
        phone: account.phone,
      });
      setOtpSent(true);
      setOtpCooldown(res?.cooldownSeconds || 30);
      setInfoMsg(`A 6-digit verification OTP has been sent to ${account.email.trim()}.`);
    } catch (err) {
      setErrorMsg(err.message || 'Could not send OTP.');
    } finally {
      setOtpSending(false);
    }
  };

  const handleStep1Submit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (!validateStep1Fields()) return;

    const normalizedEmail = account.email.trim().toLowerCase();
    const alreadyOtpVerified =
      !isFirebaseMode ||
      (otpVerificationToken && otpVerifiedEmail === normalizedEmail);

    if (!alreadyOtpVerified) {
      if (!otpSent) {
        await handleSendOtp();
        return;
      }
      if (!/^\d{6}$/.test(otpCode.trim())) {
        setErrorMsg('Please enter the 6-digit verification OTP sent to your email.');
        return;
      }
      setOtpVerifying(true);
      try {
        const res = await verifyRegistrationOtp({
          email: account.email,
          otp: otpCode,
        });
        setOtpVerificationToken(res.verificationToken || '');
        setOtpVerifiedEmail(normalizedEmail);
        setStep(2);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        setErrorMsg(err.message || 'Invalid OTP code.');
      } finally {
        setOtpVerifying(false);
      }
      return;
    }

    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMeasurementsNext = (skip = false) => {
    setSkippedMeasurements(skip);
    setErrorMsg('');
    setStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCompleteRegistration = async () => {
    const hasMeasurements =
      !skippedMeasurements &&
      Object.values(measurements).some((v) => String(v).trim().length > 0);

    setErrorMsg('');
    setSubmitting(true);
    try {
      await registerCustomer({
        fullName: account.fullName.trim() || 'SHAPE Member',
        email: account.email.trim() || 'member@shape-tailoring.example',
        phone: account.phone.trim(),
        password: account.password,
        otpVerificationToken,
        measurements: hasMeasurements
          ? {
              unit,
              ...measurements,
              updatedAt: 'Today',
            }
          : null,
        stylePreferences: {
          styles,
          garments,
          fit,
          fabrics,
          colours,
        },
      });
      navigate('/account');
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4.5rem)] bg-navy py-10 text-white sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* STEP 1: Split Layout (Create Account) */}
        {step === 1 ? (
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-6">
              <Eyebrow light>Join Our Community</Eyebrow>
              <h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl">
                Create Your{' '}
                <span className="text-gold-light">SHAPE Studio</span> Account
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-white/75">
                Get a personalised tailoring experience, track your orders, manage measurements,
                and curate your style preferences across Men&apos;s and Women&apos;s bespoke wear.
              </p>

              <div className="space-y-3 pt-2">
                {REGISTER_BENEFITS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.text} className="flex items-center gap-3 text-sm text-white/85">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-gold/30 bg-navy-800 text-gold-light">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span>{item.text}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6">
              <Card className="bg-cream-light text-navy shadow-elevated">
                <div className="text-center">
                  <Eyebrow>Create Account</Eyebrow>
                  <h2 className="mt-2 font-serif text-3xl font-semibold">Sign Up</h2>
                  <p className="mt-1 text-xs text-navy/65">
                    Step 1 of 3 — Start your bespoke tailoring journey with us.
                  </p>
                </div>

                {errorMsg ? (
                  <div className="mt-4 rounded-xl border border-[#E6B3B3] bg-status-cancelled px-3.5 py-2.5 text-xs font-medium text-status-cancelled-text">
                    {errorMsg}
                  </div>
                ) : null}

                {infoMsg ? (
                  <div className="mt-4 rounded-xl border border-[#9FD0B0] bg-status-completed px-3.5 py-2.5 text-xs font-medium text-status-completed-text">
                    {infoMsg}
                  </div>
                ) : null}

                <form onSubmit={handleStep1Submit} className="mt-6 space-y-4">
                  <Input
                    label="Full Name"
                    value={account.fullName}
                    onChange={(e) => setAccount({ ...account, fullName: e.target.value })}
                    placeholder="Full Name"
                    icon={User}
                  />
                  <Input
                    label="Email Address"
                    type="email"
                    value={account.email}
                    onChange={(e) => {
                      const nextEmail = e.target.value;
                      setAccount({ ...account, email: nextEmail });
                      if (nextEmail.trim().toLowerCase() !== otpVerifiedEmail) {
                        setOtpVerificationToken('');
                        setOtpVerifiedEmail('');
                        setOtpSent(false);
                        setOtpCode('');
                      }
                    }}
                    placeholder="Email Address"
                    icon={Mail}
                  />
                  <Input
                    label="Contact Number"
                    type="tel"
                    value={account.phone}
                    onChange={(e) => setAccount({ ...account, phone: e.target.value })}
                    placeholder="e.g., +91 98765 43210"
                    icon={Phone}
                  />

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-navy/80">Password</span>
                    <div className="relative flex items-center">
                      <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-bronze/80" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={account.password}
                        onChange={(e) => setAccount({ ...account, password: e.target.value })}
                        placeholder="Create Password (min 6 chars)"
                        className="w-full rounded-xl border border-sand bg-cream-light/60 py-2.5 pl-10 pr-10 text-sm text-navy placeholder:text-navy/40 focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/25"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label="Toggle password visibility"
                        className="absolute right-3 text-navy/50 hover:text-navy"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-navy/80">
                      Confirm Password
                    </span>
                    <div className="relative flex items-center">
                      <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-bronze/80" />
                      <input
                        type={showConfirm ? 'text' : 'password'}
                        value={account.confirmPassword}
                        onChange={(e) =>
                          setAccount({ ...account, confirmPassword: e.target.value })
                        }
                        placeholder="Confirm Password"
                        className="w-full rounded-xl border border-sand bg-cream-light/60 py-2.5 pl-10 pr-10 text-sm text-navy placeholder:text-navy/40 focus:border-gold focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold/25"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((p) => !p)}
                        aria-label="Toggle confirm password visibility"
                        className="absolute right-3 text-navy/50 hover:text-navy"
                      >
                        {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 text-xs text-navy/75 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={account.agreed}
                      onChange={(e) => setAccount({ ...account, agreed: e.target.checked })}
                      className="mt-0.5 h-4 w-4 rounded border-sand accent-navy"
                    />
                    <span>
                      I agree to the{' '}
                      <span className="font-semibold text-bronze underline">Terms &amp; Conditions</span>{' '}
                      and{' '}
                      <span className="font-semibold text-bronze underline">Privacy Policy</span>.
                    </span>
                  </label>

                  {isFirebaseMode && otpSent && otpVerifiedEmail !== account.email.trim().toLowerCase() ? (
                    <div className="space-y-3 rounded-xl border border-gold/50 bg-gold-pale/40 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy">
                          <ShieldCheck className="h-4 w-4 text-bronze" /> Email OTP Verification
                        </span>
                        <button
                          type="button"
                          disabled={otpCooldown > 0 || otpSending}
                          onClick={handleSendOtp}
                          className="text-xs font-semibold text-bronze underline disabled:opacity-50"
                        >
                          {otpCooldown > 0 ? `Resend in ${otpCooldown}s` : 'Resend OTP'}
                        </button>
                      </div>
                      <Input
                        label="6-Digit Verification OTP"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="Enter 6-digit OTP"
                      />
                    </div>
                  ) : null}

                  <Button
                    type="submit"
                    variant="primary"
                    className="w-full"
                    disabled={otpSending || otpVerifying}
                  >
                    {otpSending
                      ? 'Sending Verification OTP...'
                      : otpVerifying
                        ? 'Verifying OTP...'
                        : isFirebaseMode && otpVerifiedEmail !== account.email.trim().toLowerCase()
                          ? otpSent
                            ? 'Verify OTP & Continue'
                            : 'Send OTP & Continue'
                          : 'Continue to Measurements'}
                    <ArrowRight className="h-4 w-4" />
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
        ) : null}

        {/* STEP 2: Measurements (Optional) */}
        {step === 2 ? (
          <Card className="mx-auto max-w-4xl bg-cream-light p-6 text-navy shadow-elevated sm:p-8">
            <RegistrationStepper currentStep={2} />

            <div className="mt-8 flex flex-col justify-between gap-4 border-b border-sand/70 pb-4 sm:flex-row sm:items-end">
              <div>
                <h1 className="font-serif text-3xl font-semibold text-navy sm:text-4xl">
                  Your Measurements
                </h1>
                <p className="mt-1 text-xs text-navy/70 sm:text-sm">
                  Provide your body measurements for a perfect fit. You can also skip this now and
                  add later.
                </p>
              </div>
              <div className="inline-flex w-fit rounded-xl border border-sand bg-white p-1">
                {['cm', 'in'].map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold uppercase transition ${
                      unit === u ? 'bg-navy text-gold-light' : 'text-navy/65 hover:text-navy'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-12">
              {/* Measurement Fields */}
              <div className="space-y-4 lg:col-span-8">
                <div className="grid gap-4 rounded-2xl border border-sand/80 bg-white/80 p-4 sm:grid-cols-2">
                  <Input
                    label="Height *"
                    placeholder={unit === 'cm' ? 'e.g., 175' : 'e.g., 69'}
                    suffix={unit}
                    value={measurements.height}
                    onChange={(e) => setMeasurements({ ...measurements, height: e.target.value })}
                  />
                  <Input
                    label="Weight *"
                    placeholder={unit === 'cm' ? 'e.g., 70' : 'e.g., 154'}
                    suffix={unit === 'cm' ? 'kg' : 'lbs'}
                    value={measurements.weight}
                    onChange={(e) => setMeasurements({ ...measurements, weight: e.target.value })}
                  />
                </div>

                <div className="grid gap-4 rounded-2xl border border-sand/80 bg-white/80 p-4 sm:grid-cols-3">
                  {[
                    ['chest', 'Chest', unit === 'cm' ? '100' : '39'],
                    ['waist', 'Waist', unit === 'cm' ? '84' : '33'],
                    ['hips', 'Hips', unit === 'cm' ? '98' : '38'],
                    ['shoulder', 'Shoulder', unit === 'cm' ? '46' : '18'],
                    ['sleeveLength', 'Sleeve Length', unit === 'cm' ? '62' : '24.5'],
                    ['neck', 'Neck', unit === 'cm' ? '38' : '15'],
                  ].map(([key, label, sample]) => (
                    <Input
                      key={key}
                      label={label}
                      placeholder={`e.g., ${sample}`}
                      suffix={unit}
                      value={measurements[key]}
                      onChange={(e) =>
                        setMeasurements({ ...measurements, [key]: e.target.value })
                      }
                    />
                  ))}
                </div>
              </div>

              {/* Visual Measurement Guide Card */}
              <div className="lg:col-span-4">
                <div className="flex h-full flex-col justify-between rounded-2xl border border-sand bg-white p-5">
                  <div>
                    <div className="flex items-center gap-2 text-bronze">
                      <Info className="h-4 w-4" />
                      <h2 className="font-sans text-sm font-semibold text-navy">
                        Measurement Guide
                      </h2>
                    </div>

                    {/* Tailoring Torso Diagram */}
                    <div className="relative my-4 flex items-center justify-center rounded-xl bg-cream-light py-5">
                      <svg
                        viewBox="0 0 180 210"
                        className="h-44 w-44 text-navy"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                      >
                        {/* Neck & Shoulders */}
                        <path d="M74 18 C74 28, 106 28, 106 18" />
                        <path d="M74 24 L38 42 L26 118 L46 122 L52 64 L52 190 L88 190 L88 128 L92 128 L92 190 L128 190 L128 64 L134 122 L154 118 L142 42 L106 24" />
                        {/* Dashed guide lines */}
                        <line x1="40" y1="42" x2="140" y2="42" stroke="#AE6223" strokeDasharray="3 3" />
                        <line x1="52" y1="74" x2="128" y2="74" stroke="#AE6223" strokeDasharray="3 3" />
                        <line x1="54" y1="112" x2="126" y2="112" stroke="#AE6223" strokeDasharray="3 3" />
                        <line x1="52" y1="150" x2="128" y2="150" stroke="#AE6223" strokeDasharray="3 3" />
                      </svg>
                      <div className="absolute right-3 top-6 space-y-4 text-[10px] font-semibold">
                        <div className="rounded-full bg-gold-pale px-2 py-0.5 text-bronze border border-gold/40">
                          Shoulder
                        </div>
                        <div className="rounded-full bg-gold-pale px-2 py-0.5 text-bronze border border-gold/40">
                          Chest
                        </div>
                        <div className="rounded-full bg-gold-pale px-2 py-0.5 text-bronze border border-gold/40">
                          Waist
                        </div>
                        <div className="rounded-full bg-gold-pale px-2 py-0.5 text-bronze border border-gold/40">
                          Hips
                        </div>
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => setShowGuideModal(true)}
                  >
                    <BookOpen className="h-4 w-4 text-bronze" />
                    View Full Guide
                  </Button>
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-sand/70 pt-5 sm:flex-row">
              <Button variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>

              <button
                type="button"
                onClick={() => handleMeasurementsNext(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-bronze underline hover:text-navy"
              >
                <Clock className="h-3.5 w-3.5" />
                Skip for Now (Add Later)
              </button>

              <Button variant="primary" onClick={() => handleMeasurementsNext(false)}>
                Next Step <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        ) : null}

        {/* STEP 3: Style Preferences */}
        {step === 3 ? (
          <Card className="mx-auto max-w-4xl bg-cream-light p-6 text-navy shadow-elevated sm:p-8">
            <RegistrationStepper currentStep={3} />

            <div className="mt-8 border-b border-sand/70 pb-4">
              <h1 className="font-serif text-3xl font-semibold text-navy sm:text-4xl">
                Your Style Preferences
              </h1>
              <p className="mt-1 text-xs text-navy/70 sm:text-sm">
                Help us personalise your experience by telling us your style, garment interests,
                and fit preferences.
              </p>
            </div>

            <div className="mt-6 space-y-7">
              {/* Preferred Style */}
              <div>
                <p className="mb-3 text-sm font-semibold text-navy">
                  Preferred Style{' '}
                  <span className="text-xs font-normal text-bronze">(Select one or more)</span>
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {PREFERRED_STYLES.map((item) => {
                    const active = styles.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleMulti(setStyles, item.id)}
                        className={`relative overflow-hidden rounded-xl border p-2 text-center transition ${
                          active
                            ? 'border-gold bg-gold-pale/60 ring-2 ring-gold/40'
                            : 'border-sand bg-white hover:border-bronze'
                        }`}
                      >
                        <div className={`h-20 rounded-lg bg-gradient-to-br ${item.swatch}`} />
                        <span
                          className={`absolute right-3.5 top-3.5 flex h-5 w-5 items-center justify-center rounded-full border ${
                            active
                              ? 'border-gold bg-gold text-white'
                              : 'border-white/60 bg-white/80 text-transparent'
                          }`}
                        >
                          <Check className="h-3 w-3" strokeWidth={3} />
                        </span>
                        <span className="mt-2 block text-xs font-semibold text-navy">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Garment Interests & Fit Preference */}
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <p className="mb-3 text-sm font-semibold text-navy">
                    Garment Interests{' '}
                    <span className="text-xs font-normal text-bronze">(Select all that apply)</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {GARMENT_INTERESTS.map((item) => {
                      const active = garments.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleMulti(setGarments, item)}
                          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                            active
                              ? 'border-gold bg-gold-pale text-navy'
                              : 'border-sand bg-white text-navy/75 hover:border-bronze'
                          }`}
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              active
                                ? 'border-navy bg-navy text-white'
                                : 'border-sand bg-cream-light'
                            }`}
                          >
                            {active ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                          </span>
                          <span className="truncate">{item}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <p className="mb-3 text-sm font-semibold text-navy">Fit Preference</p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {FIT_CHOICES.map((option) => {
                      const active = fit === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setFit(option.id)}
                          className={`relative flex flex-col items-center rounded-xl border p-3 text-center transition ${
                            active
                              ? 'border-gold bg-gold-pale/70 ring-2 ring-gold/40'
                              : 'border-sand bg-white hover:border-bronze'
                          }`}
                        >
                          <Ruler className="mb-2 h-6 w-6 text-bronze" />
                          <span className="text-xs font-semibold text-navy">{option.label}</span>
                          <span className="mt-0.5 text-[10px] leading-tight text-navy/60">
                            {option.note}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Favourite Fabrics & Colour Preferences */}
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <p className="mb-3 text-sm font-semibold text-navy">
                    Favourite Fabrics{' '}
                    <span className="text-xs font-normal text-bronze">(Optional)</span>
                  </p>
                  <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                    {FABRIC_CHOICES.map((fab) => {
                      const active = fabrics.includes(fab.id);
                      return (
                        <button
                          key={fab.id}
                          type="button"
                          onClick={() => toggleMulti(setFabrics, fab.id)}
                          className={`rounded-xl border p-2 text-center transition ${
                            active
                              ? 'border-gold bg-gold-pale/70 ring-2 ring-gold/30'
                              : 'border-sand bg-white hover:border-bronze'
                          }`}
                        >
                          <div
                            className="h-10 w-full rounded-lg border border-black/10"
                            style={{ backgroundColor: fab.color }}
                          />
                          <span className="mt-1.5 block text-xs font-semibold text-navy">
                            {fab.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5">
                  <p className="mb-3 text-sm font-semibold text-navy">
                    Colour Preferences{' '}
                    <span className="text-xs font-normal text-bronze">(Optional)</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-sand bg-white p-3.5">
                    {COLOUR_SWATCHES.map((swatch) => {
                      const active = colours.includes(swatch.id);
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          title={swatch.id}
                          onClick={() => toggleMulti(setColours, swatch.id)}
                          className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition ${
                            active ? 'border-gold ring-2 ring-gold/40 scale-105' : 'border-sand'
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        >
                          {active ? (
                            <Check
                              className={`h-4 w-4 ${
                                swatch.id === 'Warm Ivory' ? 'text-navy' : 'text-white'
                              }`}
                              strokeWidth={3}
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {errorMsg && step === 3 ? (
              <div className="mt-4 rounded-xl border border-[#E6B3B3] bg-status-cancelled px-3.5 py-2.5 text-xs font-medium text-status-cancelled-text">
                {errorMsg}
              </div>
            ) : null}

            <div className="mt-8 flex items-center justify-between gap-4 border-t border-sand/70 pt-5">
              <Button variant="outline" onClick={() => setStep(2)} disabled={submitting}>
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button variant="primary" onClick={handleCompleteRegistration} disabled={submitting}>
                {submitting ? 'Creating Account...' : 'Complete Registration'} <Check className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        ) : null}
      </div>

      {/* Full Measurement Guide Modal */}
      {showGuideModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/75 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-gold/30 bg-cream-light p-6 text-navy shadow-elevated">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <div>
                <Eyebrow>Bespoke Fit Reference</Eyebrow>
                <h3 className="mt-1 font-serif text-2xl font-semibold">How to Measure</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="rounded-lg p-1.5 text-navy/60 hover:bg-cream-card hover:text-navy"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {FULL_MEASUREMENT_GUIDE.map((item) => (
                <div key={item.name} className="rounded-xl border border-sand/80 bg-white p-3.5">
                  <p className="text-xs font-semibold text-bronze">{item.name}</p>
                  <p className="mt-1 text-xs leading-relaxed text-navy/75">{item.tip}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end">
              <Button variant="primary" size="sm" onClick={() => setShowGuideModal(false)}>
                Got It
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function AdminLoginPage() {
  const {
    loginWithEmail,
    initiateLoginOtp,
    verifyAndCompleteLoginOtp,
    sendPasswordReset,
    isFirebaseMode,
  } = useAuth();
  const navigate = useNavigate();
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginInfo, setLoginInfo] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [resetView, setResetView] = useState(null); // null | 'forgot' | 'reset' | 'done'
  const [resetEmail, setResetEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetError, setResetError] = useState('');

  useEffect(() => {
    if (otpCooldown <= 0) return undefined;
    const t = setTimeout(() => setOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [otpCooldown]);

  const handleSendAdminOtp = async () => {
    setLoginError('');
    setLoginInfo('');
    if (!adminEmail.trim() || !adminPass) {
      setLoginError('Please enter your admin email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await initiateLoginOtp(adminEmail, adminPass, {
        portal: 'admin',
        remember: rememberMe,
      });
      if (res?.demoMode) {
        navigate('/admin/dashboard');
        return;
      }
      setOtpStep(true);
      setOtpCooldown(res?.cooldownSeconds || 30);
      setLoginInfo(`A 6-digit login OTP has been sent to ${adminEmail.trim()}.`);
    } catch (err) {
      setLoginError(err.message || 'Admin login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginInfo('');
    if (isFirebaseMode && (!adminEmail.trim() || !adminPass)) {
      setLoginError('Please enter your admin email and password.');
      return;
    }
    if (!isFirebaseMode) {
      setSubmitting(true);
      try {
        await loginWithEmail(adminEmail, adminPass, { portal: 'admin', remember: rememberMe });
        navigate('/admin/dashboard');
      } catch (err) {
        setLoginError(err.message || 'Admin login failed.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!otpStep) {
      await handleSendAdminOtp();
      return;
    }

    if (!/^\d{6}$/.test(otpCode.trim())) {
      setLoginError('Please enter the 6-digit login OTP sent to your admin email.');
      return;
    }
    setSubmitting(true);
    try {
      await verifyAndCompleteLoginOtp({
        email: adminEmail,
        password: adminPass,
        otp: otpCode,
        portal: 'admin',
        remember: rememberMe,
      });
      navigate('/admin/dashboard');
    } catch (err) {
      setLoginError(err.message || 'Invalid OTP code.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminResetContinue = async (e) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      setResetError('Enter your admin email address.');
      return;
    }
    setResetError('');
    if (isFirebaseMode) {
      try {
        await sendPasswordReset(resetEmail);
        setResetView('done');
      } catch (err) {
        setResetError(err.message || 'Could not send reset email.');
      }
      return;
    }
    setResetView('reset');
  };

  const handleAdminResetSave = (e) => {
    e.preventDefault();
    if (newPassword.length < 6 || newPassword !== confirmPassword) {
      setResetError('Passwords must match and be at least 6 characters.');
      return;
    }
    setResetError('');
    setResetView('done');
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
          <h1 className="mt-2 font-serif text-2xl font-semibold text-navy">
            {resetView ? 'Admin Password Recovery' : 'Admin Portal Login'}
          </h1>
          <p className="mt-1 text-xs text-navy/60">
            Admin accounts are provisioned privately in Firebase.
          </p>

          {!resetView ? (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {loginError ? (
                <p className="rounded-xl border border-[#E6B3B3] bg-status-cancelled px-3 py-2 text-xs font-medium text-status-cancelled-text">
                  {loginError}
                </p>
              ) : null}
              {loginInfo ? (
                <p className="rounded-xl border border-[#9FD0B0] bg-status-completed px-3 py-2 text-xs font-medium text-status-completed-text">
                  {loginInfo}
                </p>
              ) : null}
              <Input
                label="Admin Email"
                type="email"
                value={adminEmail}
                onChange={(e) => {
                  setAdminEmail(e.target.value);
                  if (otpStep) {
                    setOtpStep(false);
                    setOtpCode('');
                    setLoginInfo('');
                  }
                }}
                placeholder="admin@yourdomain.com"
                icon={Mail}
              />
              <Input
                label="Password"
                type="password"
                value={adminPass}
                onChange={(e) => setAdminPass(e.target.value)}
                placeholder="••••••••"
                icon={Lock}
              />
              {isFirebaseMode && otpStep ? (
                <div className="space-y-3 rounded-xl border border-gold/50 bg-gold-pale/40 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy">
                      <ShieldCheck className="h-4 w-4 text-bronze" /> Admin Login OTP
                    </span>
                    <button
                      type="button"
                      disabled={otpCooldown > 0 || submitting}
                      onClick={handleSendAdminOtp}
                      className="text-xs font-semibold text-bronze underline disabled:opacity-50"
                    >
                      {otpCooldown > 0 ? `Resend in ${otpCooldown}s` : 'Resend OTP'}
                    </button>
                  </div>
                  <Input
                    label="6-Digit Verification OTP"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit OTP"
                  />
                </div>
              ) : null}
              <div className="flex items-center justify-between text-xs">
                <label className="inline-flex cursor-pointer items-center gap-2 text-navy/80">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-sand accent-navy"
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(adminEmail);
                    setResetError('');
                    setResetView('forgot');
                  }}
                  className="font-semibold text-bronze hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
                {submitting
                  ? otpStep
                    ? 'Verifying OTP & Role...'
                    : 'Sending Admin OTP...'
                  : isFirebaseMode
                    ? otpStep
                      ? 'Verify OTP & Enter Portal'
                      : 'Send OTP & Continue'
                    : 'Enter Tailor Admin Portal'}
              </Button>
            </form>
          ) : null}

          {resetView === 'forgot' ? (
            <form onSubmit={handleAdminResetContinue} className="mt-5 space-y-4">
              {resetError ? (
                <p className="rounded-xl bg-status-cancelled px-3 py-2 text-xs text-status-cancelled-text">
                  {resetError}
                </p>
              ) : null}
              <Input
                label="Admin Email"
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="admin@yourdomain.com"
                icon={Mail}
              />
              <div className="flex justify-between gap-2">
                <Button variant="outline" size="sm" onClick={() => setResetView(null)}>
                  Back to Login
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Send Reset Link
                </Button>
              </div>
            </form>
          ) : null}

          {resetView === 'reset' ? (
            <form onSubmit={handleAdminResetSave} className="mt-5 space-y-4">
              {resetError ? (
                <p className="rounded-xl bg-status-cancelled px-3 py-2 text-xs text-status-cancelled-text">
                  {resetError}
                </p>
              ) : null}
              <Input
                label="New Password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                icon={Lock}
              />
              <Input
                label="Confirm Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                icon={Lock}
              />
              <div className="flex justify-between gap-2">
                <Button variant="outline" size="sm" onClick={() => setResetView('forgot')}>
                  Back
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Reset Password
                </Button>
              </div>
            </form>
          ) : null}

          {resetView === 'done' ? (
            <div className="mt-5 space-y-4 text-xs">
              <p className="rounded-xl border border-[#9FD0B0] bg-status-completed p-3 font-medium text-status-completed-text">
                {isFirebaseMode
                  ? `Password reset link sent to ${resetEmail}. Check your inbox, then sign in with your new credentials.`
                  : 'Admin password updated. Sign in with your new credentials.'}
              </p>
              <Button variant="primary" size="sm" className="w-full" onClick={() => setResetView(null)}>
                Return to Admin Login
              </Button>
            </div>
          ) : null}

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
