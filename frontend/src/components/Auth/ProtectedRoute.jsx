import { Navigate, useLocation } from 'react-router-dom';
import { DEFAULT_ROLE_ROUTES } from '../../context/authRoles';
import { useAuth } from '../../context/AuthContext';

/**
 * Route guard backed by AuthContext (mock session in the app shell).
 * - Unauthenticated users are redirected to `/login` with `state.from`.
 * - Authenticated users without a permitted role are redirected to their
 *   default allowed route (or `redirectTo` when explicitly supplied).
 */
export default function ProtectedRoute({ allowedRoles, redirectTo, children }) {
  const { isAuthenticated, role, signedOut, hasRole } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    if (signedOut) {
      return <Navigate to="/" replace />;
    }
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !hasRole(allowedRoles)) {
    const fallback = redirectTo || DEFAULT_ROLE_ROUTES[role] || '/';
    return <Navigate to={fallback} replace />;
  }

  return children;
}
