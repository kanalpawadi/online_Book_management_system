import { Link } from 'react-router-dom';
import { AlertTriangle, BookCopy, BookOpen, Hourglass, Users, Wallet } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApi } from '../../lib/useApi';
import { useAuth } from '../../context/AuthContext';
import { date, greeting, money } from '../../lib/format';
import BookCover from '../../components/BookCover';
import { EmptyState, PageLoader, StatCard, StatusBadge, issueStatus } from '../../components/ui';

export default function AdminDashboard() {
  const { user } = useAuth();
  const { data, loading, error } = useApi('/stats/admin');

  if (loading) return <PageLoader />;
  if (error || !data) {
    return <div className="card"><EmptyState icon={AlertTriangle} title="Could not load dashboard" text={error} /></div>;
  }
  const { totals, monthly, byCategory, popular, recent } = data;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold">{greeting()}, {user.full_name.split(' ')[0]}!</h1>
          <p className="mt-1 text-slate-500">Here&apos;s what&apos;s happening in the library today.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/issue" className="btn-accent">
            <Hourglass className="h-4 w-4" /> {totals.pending} pending request{totals.pending === 1 ? '' : 's'}
          </Link>
          <Link to="/admin/books" className="btn-primary"><BookOpen className="h-4 w-4" /> Manage books</Link>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={BookCopy} label="Total books" value={totals.copies} hint={`${totals.titles} titles · ${totals.available} on shelf`} />
        <StatCard icon={Users} label="Students" value={totals.students} tone="sky" />
        <StatCard icon={BookOpen} label="Books issued" value={totals.issued} tone="emerald" hint={`${totals.overdue} overdue`} />
        <StatCard
          icon={Wallet}
          label="Outstanding fines"
          value={money(totals.fines_outstanding)}
          tone="rose"
          hint={`${money(totals.fines_collected)} collected`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <h2 className="font-semibold">Summary</h2>
          <p className="text-sm text-slate-500">Books issued vs returned — last 6 months</p>
          <div className="mt-6 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} />
                <Tooltip cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} />
                <Legend iconType="circle" />
                <Bar dataKey="issued" name="Issued" fill="#e11d48" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="returned" name="Returned" fill="#f9a8d4" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card p-6">
          <h2 className="font-semibold">Collection by category</h2>
          <p className="text-sm text-slate-500">Copies per subject</p>
          <div className="mt-2 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                  {byCategory.map((c) => <Cell key={c.name} fill={c.color} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
            {byCategory.map((c) => (
              <li key={c.name} className="flex items-center gap-2 truncate">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: c.color }} /> {c.name} ({c.value})
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="mb-5 font-semibold">Popular books</h2>
        <div className="grid grid-cols-3 gap-4 md:grid-cols-6">
          {popular.map((b) => (
            <div key={b.id} className="group">
              <BookCover book={b} className="aspect-[3/4] w-full rounded-xl shadow-md transition group-hover:-translate-y-1" />
              <p className="mt-2 line-clamp-1 text-sm font-semibold">{b.title}</p>
              <p className="text-xs text-slate-500">{b.borrows} borrow{b.borrows === 1 ? '' : 's'}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="font-semibold">Recent activity</h2>
          <Link to="/return" className="text-sm font-semibold text-brand-600">View all →</Link>
        </div>
        {!recent.length ? (
          <EmptyState title="No activity yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Student</th><th>Book</th><th>Requested</th><th>Due</th><th>Status</th></tr></thead>
              <tbody>
                {recent.map((i) => (
                  <tr key={i.id}>
                    <td><p className="font-medium">{i.user?.full_name}</p><p className="text-xs text-slate-500">{i.user?.student_id}</p></td>
                    <td>{i.book?.title}</td>
                    <td>{date(i.requested_at)}</td>
                    <td>{date(i.due_date)}</td>
                    <td><StatusBadge status={issueStatus(i)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
