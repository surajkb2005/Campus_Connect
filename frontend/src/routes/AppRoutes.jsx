import { Navigate, Route, Routes } from 'react-router-dom';
import { HomeRedirect, ProtectedRoute, PublicOnlyRoute, RoleGuard } from './ProtectedRoute.jsx';

export default function AppRoutes({ AuthPage, DashboardPage, ProfilePage }) {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/profile" element={<ProfilePage />} />

        <Route element={<RoleGuard allowedRoles={['STUDENT']} />}>
          <Route path="/student/dashboard" element={<DashboardPage role="STUDENT" />} />
        </Route>

        <Route element={<RoleGuard allowedRoles={['ADMIN']} />}>
          <Route path="/admin/dashboard" element={<DashboardPage role="ADMIN" />} />
        </Route>
      </Route>

      <Route path="/unauthorized" element={<HomeRedirect />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
