import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, BookCheck, BookOpen, Clock, Hourglass, Mail, Phone, Receipt, School } from 'lucide-react';
import { useApi } from '../lib/useApi';
import { useAuth } from '../context/AuthContext';
import { date, greeting, initials, money } from '../lib/format';
import BookCover from '../components/BookCover';
import { EmptyState, PageLoader, StatCard, StatusBadge, issueStatus } from '../components/ui';

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data: issues, loading } = useApi('/issues', { initial: [] });

  if (loading) return <PageLoader />;

  const current = issues.filter((i) => i.status === 'issued');
  const pending = issues.filter((i) => i.status === 'requested');
  const overdue = current.filter((i) => i.is_overdue);
  const fineDue = issues.reduce((s, i) => s + i.fine_outstanding, 0);
  const readCount = issues.filter((i) => i.status === 'returned').length;

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-600 via-violet-600 to-fuchsia-600 p-8 text-white">
        <div className="absolute -right-10 -top-10 h-52 w-52 rounded-full bg-white/10" />
        <p className="text-brand-100">{greeting()},</p>
        <h1 className="mt-1 text-3xl font-bold text-white">{user.full_name} 👋</h1>
        <p className="mt-2 max-w-lg text-white/80">
          {overdue.length
            ? `You have ${overdue.length} overdue book${overdue.length > 1 ? 's' : ''}. Please return soon to stop fines growing.`
            : current.length
              ? `You're reading ${current.length} book${current.length > 1 ? 's' : ''}. Happy reading!`
              : 'No books on loan right now — find your next read in the catalogue.'}
        </p>
        <Link to="/books" className="btn mt-6 bg-white text-brand-700 hover:bg-brand-50">
          Browse books <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {overdue.length > 0 && (
        <div className="flex items-center gap-3 rounded-2xl bg-rose-50 p-4 text-rose-800 ring-1 ring-rose-200">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <p className="text-sm">
            <strong>{overdue.length} overdue</strong> — current fine {money(fineDue)}.{' '}
            <Link to="/return" className="font-semibold underline">Return now</Link>
          </p>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={BookOpen} label="Books on loan" value={current.length} tone="brand" />
        <StatCard icon={Hourglass} label="Pending requests" value={pending.length} tone="amber" />
        <StatCard icon={BookCheck} label="Books read" value={readCount} tone="emerald" />
        <StatCard icon={Receipt} label="Fine due" value={money(fineDue)} tone="rose" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-6">
          <h2 className="mb-5 text-lg font-semibold">Student profile</h2>
          <div className="flex items-center gap-4">
            <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-rose-500 text-xl font-bold text-white">
              {initials(user.full_name)}
            </div>
            <div>
              <p className="font-semibold">{user.full_name}</p>
              <p className="text-sm text-slate-500">{user.student_id}</p>
            </div>
          </div>
          <ul className="mt-6 space-y-3 text-sm">
            <li className="flex items-center gap-3 text-slate-600"><Mail className="h-4 w-4 text-slate-400" /> {user.email}</li>
            <li className="flex items-center gap-3 text-slate-600"><Phone className="h-4 w-4 text-slate-400" /> {user.phone || '—'}</li>
            <li className="flex items-center gap-3 text-slate-600"><School className="h-4 w-4 text-slate-400" /> {user.department || '—'}</li>
            <li className="flex items-center gap-3 text-slate-600"><Clock className="h-4 w-4 text-slate-400" /> Member since {date(user.created_at)}</li>
          </ul>
          <Link to="/profile" className="btn-ghost mt-6 w-full">Edit profile</Link>
        </div>

        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <h2 className="text-lg font-semibold">Current loans</h2>
            <Link to="/return" className="text-sm font-semibold text-brand-600">Manage →</Link>
          </div>
          {current.length === 0 ? (
            <EmptyState title="No books on loan" text="Request a book and it will appear here once issued." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {current.map((i) => (
                <li key={i.id} className="flex items-center gap-4 px-6 py-4">
                  <BookCover book={i.book} className="h-16 w-12 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{i.book?.title}</p>
                    <p className="text-sm text-slate-500">{i.book?.author}</p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={issueStatus(i)} />
                    <p className={`mt-1 text-xs ${i.is_overdue ? 'text-rose-600' : 'text-slate-500'}`}>
                      {i.is_overdue ? `${i.days_overdue} days late` : `Due ${date(i.due_date)} · ${i.days_left}d left`}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-lg font-semibold">Recent activity</h2>
        </div>
        {issues.length === 0 ? (
          <EmptyState title="No activity yet" text="Your requests, loans and returns will show up here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Book</th><th>Requested</th><th>Issued</th><th>Due</th><th>Returned</th><th>Status</th></tr></thead>
              <tbody>
                {issues.slice(0, 8).map((i) => (
                  <tr key={i.id}>
                    <td className="font-medium">{i.book?.title}</td>
                    <td>{date(i.requested_at)}</td>
                    <td>{date(i.issued_at)}</td>
                    <td>{date(i.due_date)}</td>
                    <td>{date(i.returned_at)}</td>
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
