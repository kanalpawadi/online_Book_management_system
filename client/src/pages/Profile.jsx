import { useState } from 'react';
import toast from 'react-hot-toast';
import { Save } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { date, initials } from '../lib/format';
import { PageHeader, Spinner } from '../components/ui';

export default function Profile() {
  const { user, setProfile } = useAuth();
  const [form, setForm] = useState({ full_name: user.full_name, phone: user.phone || '', department: user.department || '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      setProfile(await api.put('/auth/me', form));
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="My Profile" subtitle="Manage your personal details." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-brand-600 to-violet-600" />
          <div className="-mt-10 px-6 pb-6 text-center">
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-rose-500 text-2xl font-bold text-white ring-4 ring-white">
              {initials(user.full_name)}
            </div>
            <p className="mt-3 text-lg font-semibold">{user.full_name}</p>
            <p className="text-sm text-slate-500">{user.email}</p>
            <span className="badge mt-3 bg-brand-50 capitalize text-brand-700">{user.role}</span>
            <p className="mt-4 text-xs text-slate-400">Member since {date(user.created_at)}</p>
          </div>
        </div>
        <form onSubmit={submit} className="card grid gap-4 p-6 sm:grid-cols-2 lg:col-span-2">
          <div className="sm:col-span-2">
            <label className="label">Full name</label>
            <input required className="input" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div><label className="label">Email</label><input disabled className="input bg-slate-50" value={user.email} /></div>
          <div><label className="label">Student ID</label><input disabled className="input bg-slate-50" value={user.student_id || '—'} /></div>
          <div>
            <label className="label">Phone</label>
            <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="label">Department</label>
            <input className="input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <button disabled={busy} className="btn-primary">
              {busy ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />} Save changes
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
