import { NavLink } from 'react-router-dom';

const links = [['/', 'Foundation'], ['/teams', 'Đội thi'], ['/my-hackathons', 'Đã lưu'], ['/dashboard', 'Dashboard']];

export default function Navbar() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <nav aria-label="Điều hướng chính" className="mx-auto flex max-w-5xl flex-wrap items-center gap-5 px-5 py-5">
        <NavLink to="/" className="mr-auto text-xl font-bold tracking-tight text-indigo-700">HackathonHub</NavLink>
        <div className="flex flex-wrap gap-4 text-sm font-medium">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => isActive ? 'text-indigo-700 underline underline-offset-8' : 'text-slate-600 hover:text-indigo-700'}>
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </header>
  );
}
