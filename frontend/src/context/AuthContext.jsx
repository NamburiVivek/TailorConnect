import { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  getIdTokenResult,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { firebaseAuth, isFirebaseConfigured } from '../firebase/config';
import { apiRequest } from '../services/apiClient';

const AuthContext = createContext(null);

const USER_STORAGE_KEY = 'shape_demo_user';

const DEMO_USERS = {
  customer: {
    uid: 'demo-customer-01',
    name: 'Arjun Mehta',
    email: 'arjun.mehta@example.com',
    role: 'customer',
    measurements: {
      unit: 'cm',
      height: '175',
      weight: '70',
      chest: '100',
      waist: '84',
      hips: '98',
      shoulder: '46',
      sleeveLength: '62',
      neck: '38',
      updatedAt: '05 Dec 2026',
    },
    stylePreferences: {
      styles: ['Formal'],
      garments: ['Shirts', 'Suits'],
      fit: 'Regular Fit',
      fabrics: ['Cotton'],
      colours: ['Midnight Navy'],
    },
  },
  admin: {
    uid: 'demo-admin-01',
    name: 'Master Tailor (Owner)',
    email: 'admin@shape-tailoring.example',
    role: 'admin',
  },
};

export function mapFirebaseAuthError(error) {
  const code = error?.code || '';
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password. Please try again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed attempts. Please wait a moment and try again.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while reaching Firebase Authentication.';
  }
  return error?.message || 'Authentication failed. Please try again.';
}

async function hydrateFirebaseSession(firebaseUser) {
  const tokenResult = await getIdTokenResult(firebaseUser, false);
  const token = tokenResult.token;
  const claimRole =
    tokenResult.claims?.role === 'admin' && tokenResult.claims?.admin === true
      ? 'admin'
      : 'customer';

  try {
    const res = await apiRequest('/auth/me', { token });
    const data = res.data || {};
    const profile = data.profile || {};
    return {
      uid: firebaseUser.uid,
      email: firebaseUser.email || data.email || '',
      emailVerified: firebaseUser.emailVerified,
      name: profile.name || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'SHAPE Member',
      phone: profile.phone || '',
      dob: profile.dob || '',
      avatar: profile.avatarUrl || '',
      role: data.role || claimRole,
      stylePreferences: profile.stylePreferences || null,
      measurements: profile.measurements || null,
      favouriteDesignIds: profile.favouriteDesignIds || [],
    };
  } catch {
    // Fallback if Express API is temporarily offline while Firebase Auth is active
    return {
      uid: firebaseUser.uid,
      email: firebaseUser.email || '',
      emailVerified: firebaseUser.emailVerified,
      name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'SHAPE Member',
      role: claimRole,
    };
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    if (isFirebaseConfigured) return null;
    try {
      const savedUser =
        sessionStorage.getItem(USER_STORAGE_KEY) || localStorage.getItem(USER_STORAGE_KEY);
      if (savedUser) return JSON.parse(savedUser);
      const savedRole =
        sessionStorage.getItem('shape_demo_role') || localStorage.getItem('shape_demo_role');
      return savedRole && DEMO_USERS[savedRole] ? DEMO_USERS[savedRole] : null;
    } catch {
      return null;
    }
  });

  const [authLoading, setAuthLoading] = useState(() => Boolean(isFirebaseConfigured));
  const otpGateActiveRef = useRef(false);

  useEffect(() => {
    if (!isFirebaseConfigured || !firebaseAuth) {
      setAuthLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      if (otpGateActiveRef.current) return;
      if (!firebaseUser) {
        setUser(null);
        setAuthLoading(false);
        return;
      }
      try {
        const hydrated = await hydrateFirebaseSession(firebaseUser);
        setUser(hydrated);
      } catch {
        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const persistDemoUser = (nextUser, remember = false) => {
    sessionStorage.removeItem(USER_STORAGE_KEY);
    sessionStorage.removeItem('shape_demo_role');
    localStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem('shape_demo_role');

    if (nextUser) {
      const target = remember ? localStorage : sessionStorage;
      target.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      target.setItem('shape_demo_role', nextUser.role);
    }
    setUser(nextUser);
  };

  const loginAs = (role, customProfile = {}, options = {}) => {
    if (isFirebaseConfigured) {
      throw new Error('Demo login bypass is disabled when Firebase Authentication is active.');
    }
    const base = DEMO_USERS[role];
    if (!base) return;
    const nextUser = {
      ...base,
      ...customProfile,
      role,
    };
    persistDemoUser(nextUser, Boolean(options.remember));
  };

  const loginWithEmail = async (email, password, { portal = 'customer', remember = true } = {}) => {
    if (!isFirebaseConfigured || !firebaseAuth) {
      loginAs(
        portal,
        email ? { name: email.split('@')[0].replace(/[._-]/g, ' '), email } : undefined,
        { remember }
      );
      return null;
    }

    try {
      await setPersistence(
        firebaseAuth,
        remember ? browserLocalPersistence : browserSessionPersistence
      );
      const cred = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      const tokenResult = await getIdTokenResult(cred.user, true);

      if (portal === 'admin') {
        const isClaimAdmin =
          tokenResult.claims?.role === 'admin' && tokenResult.claims?.admin === true;
        if (!isClaimAdmin) {
          await signOut(firebaseAuth);
          throw new Error('Access denied. This account does not have tailor admin privileges.');
        }
        await apiRequest('/auth/admin-check', { token: tokenResult.token });
      }

      const hydrated = await hydrateFirebaseSession(cred.user);
      if (portal === 'admin' && hydrated.role !== 'admin') {
        await signOut(firebaseAuth);
        throw new Error('Access denied. Admin privileges required.');
      }
      setUser(hydrated);
      return hydrated;
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  };

  const initiateLoginOtp = async (
    email,
    password,
    { portal = 'customer', remember = true } = {}
  ) => {
    if (!isFirebaseConfigured || !firebaseAuth) {
      await loginWithEmail(email, password, { portal, remember });
      return { demoMode: true };
    }

    otpGateActiveRef.current = true;
    try {
      await setPersistence(
        firebaseAuth,
        remember ? browserLocalPersistence : browserSessionPersistence
      );
      const cred = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      const tokenResult = await getIdTokenResult(cred.user, true);

      if (portal === 'admin') {
        const isClaimAdmin =
          tokenResult.claims?.role === 'admin' && tokenResult.claims?.admin === true;
        if (!isClaimAdmin) {
          throw new Error('Access denied. This account does not have tailor admin privileges.');
        }
        await apiRequest('/auth/admin-check', { token: tokenResult.token });
      }

      const res = await apiRequest('/auth/login-otp/send', {
        method: 'POST',
        token: tokenResult.token,
        body: { name: cred.user.displayName || '' },
      });
      return res.data;
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    } finally {
      await signOut(firebaseAuth).catch(() => {});
      setUser(null);
      otpGateActiveRef.current = false;
    }
  };

  const verifyAndCompleteLoginOtp = async ({
    email,
    password,
    otp,
    portal = 'customer',
    remember = true,
  }) => {
    if (!isFirebaseConfigured || !firebaseAuth) {
      return loginWithEmail(email, password, { portal, remember });
    }
    await apiRequest('/auth/login-otp/verify', {
      method: 'POST',
      body: {
        email: email.trim(),
        otp: otp.trim(),
      },
    });
    return loginWithEmail(email, password, { portal, remember });
  };

  const sendRegistrationOtp = async ({ fullName, email, phone }) => {
    if (!isFirebaseConfigured) {
      return { email: email.trim(), cooldownSeconds: 30, demoMode: true };
    }
    const res = await apiRequest('/auth/register-otp/send', {
      method: 'POST',
      body: {
        name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
      },
    });
    return res.data;
  };

  const verifyRegistrationOtp = async ({ email, otp }) => {
    if (!isFirebaseConfigured) {
      return { verified: true, verificationToken: 'demo-otp-token' };
    }
    const res = await apiRequest('/auth/register-otp/verify', {
      method: 'POST',
      body: {
        email: email.trim(),
        otp: otp.trim(),
      },
    });
    return res.data;
  };

  const registerCustomer = async ({
    fullName,
    email,
    phone = '',
    password,
    otpVerificationToken = '',
    measurements = null,
    stylePreferences = null,
  }) => {
    if (!isFirebaseConfigured || !firebaseAuth) {
      const demoProfile = {
        name: fullName.trim() || 'SHAPE Member',
        email: email.trim() || 'member@shape-tailoring.example',
        phone: phone.trim(),
        measurements,
        stylePreferences,
      };
      loginAs('customer', demoProfile);
      return demoProfile;
    }

    try {
      const cred = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
      await updateProfile(cred.user, { displayName: fullName.trim() });
      sendEmailVerification(cred.user).catch(() => {});

      const token = await cred.user.getIdToken(true);
      const onboardRes = await apiRequest('/customers/onboard', {
        method: 'POST',
        token,
        body: {
          name: fullName.trim(),
          phone: phone.trim(),
          otpVerificationToken,
          measurements,
          stylePreferences,
        },
      });

      const nextUser = {
        uid: cred.user.uid,
        email: cred.user.email,
        emailVerified: cred.user.emailVerified,
        name: fullName.trim(),
        phone: phone.trim(),
        role: 'customer',
        measurements: onboardRes?.data?.profile?.measurements || measurements,
        stylePreferences: onboardRes?.data?.profile?.stylePreferences || stylePreferences,
      };
      setUser(nextUser);
      return nextUser;
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  };

  const sendPasswordReset = async (email) => {
    if (!isFirebaseConfigured || !firebaseAuth) {
      return true;
    }
    try {
      await sendPasswordResetEmail(firebaseAuth, email.trim());
      return true;
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  };

  const logout = async () => {
    if (isFirebaseConfigured && firebaseAuth) {
      await signOut(firebaseAuth);
      setUser(null);
      return;
    }
    persistDemoUser(null);
  };

  const updateCustomerProfile = (updates) => {
    if (!user) return null;
    if (isFirebaseConfigured) {
      const next = { ...user, ...updates };
      setUser(next);
      return next;
    }
    return persistDemoUser(
      { ...user, ...updates },
      Boolean(localStorage.getItem(USER_STORAGE_KEY))
    );
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        isAuthenticated: Boolean(user),
        authLoading,
        isFirebaseMode: isFirebaseConfigured,
        loginWithEmail,
        initiateLoginOtp,
        verifyAndCompleteLoginOtp,
        sendRegistrationOtp,
        verifyRegistrationOtp,
        registerCustomer,
        sendPasswordReset,
        loginAsCustomer: (profile, options) => loginAs('customer', profile, options),
        loginAsAdmin: (profile, options) => loginAs('admin', profile, options),
        updateCustomerProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
