import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Enforces separate route protection between Customer and Admin portals.
 * @param {{ allowedRole: 'customer' | 'admin' }} props
 */
export function ProtectedRoute({ allowedRole }) {
  const { isAuthenticated, role, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-8 text-xs font-semibold uppercase tracking-widest text-bronze">
        Verifying SHAPE Session...
      </div>
    );
  }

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
