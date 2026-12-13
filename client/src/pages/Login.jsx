import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Lock, LogIn, Mail } from 'lucide-react';
import AuthShell from './AuthShell';
import { Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const me = await login(form.email.trim(), form.password);
      toast.success(`Welcome back, ${me.full_name?.split(' ')[0] || 'reader'}!`);
      const home = me.role === 'admin' ? '/admin' : '/dashboard';
      const from = location.state?.from;
      navigate(from && from !== '/login' ? from : home, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      side={
        <>
          <h2 className="font-display text-5xl font-bold leading-tight text-white">Welcome Back,<br />Seeker.</h2>
          <p className="mt-4 max-w-sm text-white/85">
            Your next great read is waiting. Sign in to request books, track due dates and manage your library account.
          </p>
        </>
      }
    >
      <h1 className="text-3xl font-bold">Sign in to your account</h1>
      <p className="mt-2 text-slate-500">Students and librarians use the same login.</p>

      <form onSubmit={submit} className="mt-8 space-y-5">
        {error && <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200">{error}</div>}
        <div>
          <label className="label">Email address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input type="email" required className="input pl-10" placeholder="you@college.edu"
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
        </div>
        <div>
          <label className="label">Password</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input type={show ? 'text' : 'password'} required className="input px-10" placeholder="••••••••"
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-slate-600">
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <button disabled={busy} className="btn-accent w-full py-3">
          {busy ? <Spinner className="h-4 w-4" /> : <LogIn className="h-4 w-4" />} Sign in
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-500">
        New to BookNest?{' '}
        <Link to="/register" className="font-semibold text-brand-600 hover:underline">Create a student account</Link>
      </p>
      <p className="mt-2 text-center text-sm"><Link to="/" className="text-slate-400 hover:text-slate-600">← Back to home</Link></p>
    </AuthShell>
  );
}
