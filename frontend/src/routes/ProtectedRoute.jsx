import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Enforces separate route protection between Customer and Admin portals.
 * @param {{ allowedRole: 'customer' | 'admin' }} props
 */
export function ProtectedRoute({ allowedRole }) {
  const { isAuthenticated, role } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    const redirectTo = allowedRole === 'admin' ? '/admin/login' : '/login';
    return <Navigate to={redirectTo} state={{ from: location.pathname }} replace />;
  }

  if (role !== allowedRole) {
    const fallback = role === 'admin' ? '/admin/dashboard' : '/account';
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
}
