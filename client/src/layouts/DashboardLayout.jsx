import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookCheck, BookMarked, BookUp, Globe, LayoutDashboard, Library, LogOut, Mail, Menu, Receipt, UserCircle, Users, X,
} from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { initials } from '../lib/format';

const studentNav = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/books', label: 'Browse Books', icon: Library, external: true },
  { to: '/issue', label: 'Issue / Request', icon: BookUp },
  { to: '/return', label: 'Return Books', icon: BookCheck },
  { to: '/fines', label: 'Fine Details', icon: Receipt },
  { to: '/profile', label: 'My Profile', icon: UserCircle },
];

const adminNav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/books', label: 'Manage Books', icon: BookMarked },
  { to: '/admin/students', label: 'Students', icon: Users },
  { to: '/issue', label: 'Issue Requests', icon: BookUp },
  { to: '/return', label: 'Returns', icon: BookCheck },
  { to: '/fines', label: 'Fines', icon: Receipt },
  { to: '/admin/messages', label: 'Messages', icon: Mail },
  { to: '/profile', label: 'Profile', icon: UserCircle },
];

export default function DashboardLayout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const nav = isAdmin ? adminNav : studentNav;

  const doLogout = async () => {
    await logout();
    navigate('/login');
  };

  const sidebar = (
    <div className="flex h-full flex-col bg-brand-900 text-slate-300">
      <div className="flex h-16 items-center px-5">
        <Logo light />
      </div>
      <div className="mx-4 mb-4 rounded-xl bg-white/5 p-3 text-xs">
        <span className="badge bg-amber-400/20 text-amber-300">{isAdmin ? 'Librarian / Admin' : 'Student'}</span>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {nav.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive ? 'bg-white text-brand-700 shadow-lg' : 'hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px]" /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 p-3">
        <Link to="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-white/10 hover:text-white">
          <Globe className="h-[18px] w-[18px]" /> Visit website
        </Link>
        <button onClick={doLogout} className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-rose-300 hover:bg-rose-500/10">
          <LogOut className="h-[18px] w-[18px]" /> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-64 animate-fade-up">{sidebar}</aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/70 bg-white/80 px-4 backdrop-blur-lg sm:px-8">
          <div className="flex items-center gap-3">
            <button className="rounded-lg p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
              {open ? <X /> : <Menu />}
            </button>
            <p className="hidden text-sm text-slate-500 sm:block">
              Welcome back, <span className="font-semibold text-slate-800">{user?.full_name?.split(' ')[0] || 'Reader'}</span>
            </p>
          </div>
          <Link to="/profile" className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-semibold leading-tight">{user?.full_name}</p>
              <p className="text-xs text-slate-500">{user?.student_id || user?.email}</p>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-amber-400 to-rose-500 text-sm font-bold text-white">
              {initials(user?.full_name)}
            </div>
          </Link>
        </header>
        <main className="mx-auto max-w-7xl p-4 sm:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
