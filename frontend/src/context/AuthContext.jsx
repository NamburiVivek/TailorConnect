import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const DEMO_USERS = {
  customer: {
    uid: 'demo-customer-01',
    name: 'Arjun Mehta',
    email: 'arjun.mehta@example.com',
    role: 'customer',
  },
  admin: {
    uid: 'demo-admin-01',
    name: 'Master Tailor (Owner)',
    email: 'admin@shape-tailoring.example',
    role: 'admin',
  },
};

/**
 * Phase 1 Auth Context shell.
 * Supports switching between Public, Customer, and Admin portal views during Phase 1
 * before Firebase Auth is wired in Phase 2.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const savedRole = sessionStorage.getItem('shape_demo_role');
    return savedRole && DEMO_USERS[savedRole] ? DEMO_USERS[savedRole] : null;
  });

  const loginAs = (role, customProfile = {}) => {
    const base = DEMO_USERS[role];
    if (!base) return;
    const nextUser = { ...base, ...customProfile, role };
    sessionStorage.setItem('shape_demo_role', role);
    setUser(nextUser);
  };

  const logout = () => {
    sessionStorage.removeItem('shape_demo_role');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        isAuthenticated: Boolean(user),
        loginAsCustomer: (profile) => loginAs('customer', profile),
        loginAsAdmin: (profile) => loginAs('admin', profile),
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
