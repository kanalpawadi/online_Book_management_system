import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Search, ShieldCheck, Trash2, Users } from 'lucide-react';
import { api, qs } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import { useAuth } from '../../context/AuthContext';
import { date, initials } from '../../lib/format';
import { ConfirmButton, EmptyState, PageHeader, PageLoader } from '../../components/ui';

export default function Students() {
  const { user: me } = useAuth();
  const [term, setTerm] = useState('');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const { data: users, loading, reload } = useApi(`/users${qs({ search, role })}`, { initial: [] });

  useEffect(() => {
    const t = setTimeout(() => setSearch(term), 300);
    return () => clearTimeout(t);
  }, [term]);

  const changeRole = async (u) => {
    try {
      await api.patch(`/users/${u.id}/role`, { role: u.role === 'admin' ? 'student' : 'admin' });
      toast.success('Role updated');
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const remove = async (u) => {
    try {
      await api.del(`/users/${u.id}`);
      toast.success('Account deleted');
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <>
      <PageHeader title="Students & Members" subtitle="Manage student accounts and librarian access." />
      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input className="input pl-9" placeholder="Search name, email or student ID…" value={term} onChange={(e) => setTerm(e.target.value)} />
          </div>
          <select className="input sm:w-44" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All roles</option>
            <option value="student">Students</option>
            <option value="admin">Admins</option>
          </select>
        </div>
        {loading ? (
          <PageLoader />
        ) : !users.length ? (
          <EmptyState icon={Users} title="No members found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Member</th><th>Student ID</th><th>Department</th><th>On loan</th><th>Pending</th>
                  <th>Total borrowed</th><th>Joined</th><th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div
                          className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-xs font-bold text-white ${
                            u.role === 'admin' ? 'bg-brand-600' : 'bg-gradient-to-br from-amber-400 to-rose-500'
                          }`}
                        >
                          {initials(u.full_name)}
                        </div>
                        <div>
                          <p className="font-medium">
                            {u.full_name} {u.role === 'admin' && <span className="badge ml-1 bg-brand-50 text-brand-700">Admin</span>}
                          </p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="font-mono text-xs">{u.student_id || '—'}</td>
                    <td>{u.department || '—'}</td>
                    <td>{u.active_loans}</td>
                    <td>{u.pending_requests}</td>
                    <td>{u.total_borrowed}</td>
                    <td>{date(u.created_at)}</td>
                    <td>
                      {u.id !== me.id && (
                        <div className="flex justify-end gap-2">
                          <ConfirmButton
                            className="btn-ghost btn-sm"
                            onConfirm={() => changeRole(u)}
                            message={u.role === 'admin' ? `Remove admin access from ${u.full_name}?` : `Make ${u.full_name} a librarian/admin?`}
                          >
                            <ShieldCheck className="h-3.5 w-3.5" /> {u.role === 'admin' ? 'Demote' : 'Make admin'}
                          </ConfirmButton>
                          <ConfirmButton
                            className="btn-danger btn-sm"
                            onConfirm={() => remove(u)}
                            message={`Permanently delete ${u.full_name}'s account and history? This cannot be undone.`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </ConfirmButton>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
