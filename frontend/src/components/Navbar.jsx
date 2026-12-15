import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const links = [['/', 'Hackathon'], ['/teams', 'Đội thi'], ['/my-hackathons', 'Đã lưu'], ['/dashboard', 'Tổng quan']];
const itemClass = ({ isActive }) => isActive ? 'text-indigo-700 underline underline-offset-8' : 'text-slate-600 hover:text-indigo-700';

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <header className="border-b border-slate-200 bg-white">
      <nav aria-label="Điều hướng chính" className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-5 gap-y-3 px-4 py-4 sm:px-5">
        <NavLink to="/" className="mr-auto min-w-0 truncate text-lg font-bold tracking-tight text-indigo-700 sm:text-xl">HackathonHub</NavLink>
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium">
          {links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'} className={itemClass}>{label}</NavLink>)}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm font-medium">
          {user ? <>
            <NavLink to="/profile" className={itemClass}>Hồ sơ</NavLink>
            {user.role === 'admin' && <NavLink to="/admin/hackathons" className={itemClass}>Quản trị</NavLink>}
            <button onClick={logout} className="text-slate-600 hover:text-indigo-700">Đăng xuất</button>
          </> : <NavLink to="/login" className={itemClass}>Đăng nhập</NavLink>}
        </div>
      </nav>
    </header>
  );
}
