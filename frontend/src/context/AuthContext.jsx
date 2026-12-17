import { createContext, useContext, useState } from 'react';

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

/**
 * Auth Context with Phase 3 onboarding persistence (measurements & style preferences)
 * ready to be swapped for Firebase Auth + Firestore in Phase 2.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = sessionStorage.getItem(USER_STORAGE_KEY);
      if (savedUser) return JSON.parse(savedUser);
      const savedRole = sessionStorage.getItem('shape_demo_role');
      return savedRole && DEMO_USERS[savedRole] ? DEMO_USERS[savedRole] : null;
    } catch {
      return null;
    }
  });

  const persistUser = (nextUser) => {
    if (!nextUser) {
      sessionStorage.removeItem(USER_STORAGE_KEY);
      sessionStorage.removeItem('shape_demo_role');
    } else {
      sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      sessionStorage.setItem('shape_demo_role', nextUser.role);
    }
    setUser(nextUser);
  };

  const loginAs = (role, customProfile = {}) => {
    const base = DEMO_USERS[role];
    if (!base) return;
    const nextUser = {
      ...base,
      ...customProfile,
      role,
    };
    persistUser(nextUser);
  };

  const logout = () => {
    persistUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        isAuthenticated: Boolean(user),
        loginAsCustomer: (profile) => loginAs('customer', profile),
        loginAsAdmin: (profile) => loginAs('admin', profile),
        updateCustomerProfile: (updates) =>
          user ? persistUser({ ...user, ...updates }) : null,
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
