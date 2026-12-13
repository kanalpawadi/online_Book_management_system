import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckCircle2, UserPlus } from 'lucide-react';
import AuthShell from './AuthShell';
import { Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';

const DEPARTMENTS = ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil', 'Commerce', 'Arts', 'Science', 'Management', 'Other'];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: '', email: '', student_id: '', phone: '', department: '', password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) return setError('Password must be at least 6 characters');
    if (form.password !== form.confirm) return setError('Passwords do not match');
    setBusy(true);
    try {
      const { confirm: _c, ...payload } = form;
      await register(payload);
      toast.success('Account created — welcome to BookNest!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      tone="brand"
      side={
        <>
          <h2 className="font-display text-5xl font-bold leading-tight text-white">Join the<br />reading club.</h2>
          <ul className="mt-6 space-y-3 text-white/90">
            {['Request books online in one click', 'Track due dates & avoid fines', 'Personal dashboard with your reading history'].map((t) => (
              <li key={t} className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-amber-300" /> {t}</li>
            ))}
          </ul>
        </>
      }
    >
      <h1 className="text-3xl font-bold">Add new student</h1>
      <p className="mt-2 text-slate-500">Create your library account to start borrowing.</p>

      <form onSubmit={submit} className="mt-8 grid gap-4 sm:grid-cols-2">
        {error && <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200 sm:col-span-2">{error}</div>}
        <div className="sm:col-span-2">
          <label className="label">Full name *</label>
          <input required className="input" placeholder="Jane Doe" value={form.full_name} onChange={set('full_name')} />
        </div>
        <div>
          <label className="label">Student ID *</label>
          <input required className="input" placeholder="STU2026001" value={form.student_id} onChange={set('student_id')} />
        </div>
        <div>
          <label className="label">Phone</label>
          <input className="input" placeholder="+91 98765 43210" value={form.phone} onChange={set('phone')} />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Email address *</label>
          <input required type="email" className="input" placeholder="you@college.edu" value={form.email} onChange={set('email')} />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Department</label>
          <select className="input" value={form.department} onChange={set('department')}>
            <option value="">Select department</option>
            {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Password *</label>
          <input required type="password" className="input" placeholder="Min. 6 characters" value={form.password} onChange={set('password')} />
        </div>
        <div>
          <label className="label">Confirm password *</label>
          <input required type="password" className="input" placeholder="Repeat password" value={form.confirm} onChange={set('confirm')} />
        </div>
        <button disabled={busy} className="btn-primary py-3 sm:col-span-2">
          {busy ? <Spinner className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />} Create account
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already a member? <Link to="/login" className="font-semibold text-brand-600 hover:underline">Sign in</Link>
      </p>
    </AuthShell>
  );
}
