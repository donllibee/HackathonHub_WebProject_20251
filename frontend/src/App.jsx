import { Route, Routes } from 'react-router-dom';
import MainLayout from './layouts/MainLayout.jsx';
import Hackathons from './pages/Hackathons.jsx';
import HackathonDetail from './pages/HackathonDetail.jsx';
import AdminHackathons from './pages/AdminHackathons.jsx';
import Placeholder from './pages/Placeholder.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Profile from './pages/Profile.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Hackathons />} />
        <Route path="hackathons/:id" element={<HackathonDetail />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route element={<ProtectedRoute role="admin" />}>
          <Route path="admin/hackathons" element={<AdminHackathons />} />
        </Route>
        <Route element={<ProtectedRoute />}>
        <Route path="profile" element={<Profile />} />
        <Route path="teams" element={<Placeholder title="Đội thi" />} />
        <Route path="teams/:id" element={<Placeholder title="Chi tiết đội" />} />
        <Route path="teams/:id/board" element={<Placeholder title="Bảng công việc" />} />
        <Route path="my-hackathons" element={<Placeholder title="Cuộc thi đã lưu" />} />
        <Route path="dashboard" element={<Placeholder title="Dashboard" />} />
        </Route>
        <Route path="*" element={<Placeholder title="Không tìm thấy trang" notFound />} />
      </Route>
    </Routes>
  );
}
