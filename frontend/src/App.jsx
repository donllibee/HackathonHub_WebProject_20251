import { Route, Routes } from 'react-router-dom';
import MainLayout from './layouts/MainLayout.jsx';
import Hackathons from './pages/Hackathons.jsx';
import HackathonDetail from './pages/HackathonDetail.jsx';
import AdminHackathons from './pages/AdminHackathons.jsx';
import Placeholder from './pages/Placeholder.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import Profile from './pages/Profile.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Teams from './pages/Teams.jsx';
import TeamDetail from './pages/TeamDetail.jsx';
import MyHackathons from './pages/MyHackathons.jsx';
import Dashboard from './pages/Dashboard.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Hackathons />} />
        <Route path="hackathons/:id" element={<HackathonDetail />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route element={<ProtectedRoute role="admin" />}>
          <Route path="admin/hackathons" element={<AdminHackathons />} />
        </Route>
        <Route element={<ProtectedRoute />}>
        <Route path="profile" element={<Profile />} />
        <Route path="teams" element={<Teams />} />
        <Route path="teams/:id" element={<TeamDetail />} />
        <Route path="teams/:id/board" element={<TeamDetail board />} />
        <Route path="my-hackathons" element={<MyHackathons />} />
        <Route path="dashboard" element={<Dashboard />} />
        </Route>
        <Route path="*" element={<Placeholder title="Không tìm thấy trang" notFound />} />
      </Route>
    </Routes>
  );
}
