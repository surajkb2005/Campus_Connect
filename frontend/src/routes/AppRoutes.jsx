import { Navigate, Route, Routes } from 'react-router-dom';
import { HomeRedirect, ProtectedRoute, PublicOnlyRoute, RoleGuard } from './ProtectedRoute.jsx';

export default function AppRoutes({
  LandingPage,
  AuthPage,
  DashboardPage,
  ProfilePage,
  Header,
  ExploreClubsPage,
  ClubDetailsPage,
  CreateClubPage,
  MyClubsPage,
  MyPositionApplicationsPage,
  AdminClubApprovalsPage,
  AdminEventsPage,
  ClubEventsPage,
  EventDetailsPage,
  MyRegistrationsPage,
  CoordinatorClubPage,
}) {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect LandingPage={LandingPage} />} />
      <Route path="/clubs" element={<ExploreClubsPage Header={Header} />} />
      <Route path="/clubs/:clubId" element={<ClubDetailsPage Header={Header} />} />
      <Route path="/events" element={<ClubEventsPage Header={Header} />} />
      <Route path="/events/:eventId" element={<EventDetailsPage Header={Header} />} />

      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/clubs/new" element={<CreateClubPage Header={Header} />} />
        <Route path="/clubs/:clubId/manage" element={<CoordinatorClubPage Header={Header} />} />
        <Route path="/my-clubs" element={<MyClubsPage Header={Header} />} />

        <Route element={<RoleGuard allowedRoles={['STUDENT']} />}>
          <Route path="/student/dashboard" element={<DashboardPage role="STUDENT" />} />
          <Route path="/my-applications" element={<MyPositionApplicationsPage Header={Header} />} />
          <Route path="/my-registrations" element={<MyRegistrationsPage Header={Header} />} />
        </Route>

        <Route element={<RoleGuard allowedRoles={['ADMIN']} />}>
          <Route path="/admin/dashboard" element={<DashboardPage role="ADMIN" />} />
          <Route path="/admin/clubs" element={<AdminClubApprovalsPage Header={Header} />} />
          <Route path="/admin/events" element={<AdminEventsPage Header={Header} />} />
        </Route>
      </Route>

      <Route path="/unauthorized" element={<HomeRedirect LandingPage={LandingPage} />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
