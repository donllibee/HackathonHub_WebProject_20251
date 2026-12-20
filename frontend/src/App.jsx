import { Navigate, Route, Routes } from 'react-router-dom';
import MainLayout from './layouts/MainLayout.jsx';
import Hackathons from './pages/Hackathons.jsx';
import HackathonDetail from './pages/HackathonDetail.jsx';
import AdminUsers from './pages/AdminUsers.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AdminHackathons from './pages/AdminHackathons.jsx';
import Placeholder from './pages/Placeholder.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import VerifyEmailChange from './pages/VerifyEmailChange.jsx';
import PublicProfile from './pages/PublicProfile.jsx';
import Onboarding from './pages/Onboarding.jsx';
import OnboardingGuard from './components/OnboardingGuard.jsx';
import AccountSecurity from './pages/AccountSecurity.jsx';
import Profile from './pages/Profile.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Teams from './pages/Teams.jsx';
import TeamDetail from './pages/TeamDetail.jsx';
import MyHackathons from './pages/MyHackathons.jsx';
import Schedule from './pages/Schedule.jsx';
import MyTasks from './pages/MyTasks.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<ProtectedRoute />}><Route path="onboarding" element={<Onboarding />} /></Route>
      <Route element={<MainLayout />}>
        <Route element={<OnboardingGuard />}><Route index element={<Hackathons />} />
        <Route path="hackathons/:id" element={<HackathonDetail />} /></Route>
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="verify-email-change" element={<VerifyEmailChange />} />
        <Route element={<ProtectedRoute />}><Route path="account/security" element={<AccountSecurity />} /></Route>
        <Route element={<ProtectedRoute />}><Route element={<OnboardingGuard />}><Route element={<ProtectedRoute role="admin" />}>
          <Route path="admin/users" element={<AdminUsers />} />
          <Route path="admin/dashboard" element={<AdminDashboard />} />
          <Route path="admin/hackathons" element={<AdminHackathons />} />
        </Route>
        <Route path="profile" element={<Profile />} />
        <Route path="profile/activity" element={<Navigate to="/profile" replace />} />
        <Route path="profile/preview" element={<PublicProfile preview />} />
        <Route path="users/:userId" element={<PublicProfile />} />
        <Route path="teams" element={<Teams />} />
        <Route path="teams/:id" element={<TeamDetail />} />
        <Route path="teams/:id/board" element={<TeamDetail board />} />
        <Route path="my-hackathons" element={<MyHackathons />} />
        <Route path="schedule" element={<Schedule />} />
        <Route path="my-tasks" element={<MyTasks />} />
        <Route path="dashboard" element={<Navigate to="/" replace />} />
        </Route></Route>
        <Route path="*" element={<Placeholder title="Không tìm thấy trang" notFound />} />
      </Route>
    </Routes>
  );
}
