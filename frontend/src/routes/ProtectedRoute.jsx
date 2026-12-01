import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function getDashboardPath(user) {
  if (user?.role === 'ADMIN') return '/admin/dashboard';
  if (user?.role === 'STUDENT') return '/student/dashboard';
  return '/login';
}

function SessionLoading() {
  return (
    <div className="loading-screen">
      <div className="loading-mark"><span /><span /><span /><span /></div>
      <p>Checking your session...</p>
    </div>
  );
}

export function HomeRedirect({ LandingPage }) {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) return <SessionLoading />;
  if (isAuthenticated) return <Navigate to={getDashboardPath(user)} replace />;
  return LandingPage ? <LandingPage /> : <Navigate to="/login" replace />;
}

export function PublicOnlyRoute() {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) return <SessionLoading />;
  if (isAuthenticated) return <Navigate to={getDashboardPath(user)} replace />;
  return <Outlet />;
}

export function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) return <SessionLoading />;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}

export function RoleGuard({ allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) return <SessionLoading />;
  if (!allowedRoles.includes(user?.role)) {
    return <Navigate to={getDashboardPath(user)} replace />;
  }
  return <Outlet />;
}
