import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Mail, MapPin, Menu, Phone, X } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/books', label: 'Books' },
  { to: '/categories', label: 'Categories' },
  { to: '/about', label: 'About & Contact' },
];

export default function PublicLayout() {
  const { user, isAdmin } = useAuth();
  const [open, setOpen] = useState(false);
  const navCls = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:text-slate-900'}`;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={navCls}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <Link to={isAdmin ? '/admin' : '/dashboard'} className="btn-primary">
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost">Log in</Link>
                <Link to="/register" className="btn-primary">Join Library</Link>
              </>
            )}
          </div>
          <button className="rounded-lg p-2 md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open && (
          <div className="border-t border-slate-100 bg-white px-4 py-3 md:hidden" onClick={() => setOpen(false)}>
            <div className="flex flex-col gap-1">
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end} className={navCls}>{l.label}</NavLink>
              ))}
              {user ? (
                <Link to={isAdmin ? '/admin' : '/dashboard'} className="btn-primary mt-2">Dashboard</Link>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link to="/login" className="btn-ghost">Log in</Link>
                  <Link to="/register" className="btn-primary">Join</Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-brand-900 text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo light />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              A modern digital library for students — discover, borrow and return books with ease,
              and let librarians manage everything from one dashboard.
            </p>
          </div>
          <div>
            <h4 className="mb-3 font-semibold text-white">Explore</h4>
            <ul className="space-y-2 text-sm">
              {links.map((l) => (
                <li key={l.to}><Link className="hover:text-white" to={l.to}>{l.label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="mb-3 font-semibold text-white">Visit us</h4>
            <ul className="space-y-2 text-sm">
              <li className="flex gap-2"><MapPin className="h-4 w-4 shrink-0 text-amber-400" /> Central Campus, Library Block</li>
              <li className="flex gap-2"><Phone className="h-4 w-4 shrink-0 text-amber-400" /> +91 98765 43210</li>
              <li className="flex gap-2"><Mail className="h-4 w-4 shrink-0 text-amber-400" /> library@booknest.edu</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} BookNest Library Management System. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
