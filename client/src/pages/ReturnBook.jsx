import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, BookCheck, CalendarClock, Search, Undo2 } from 'lucide-react';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useAuth } from '../context/AuthContext';
import { date, money } from '../lib/format';
import BookCover from '../components/BookCover';
import { ConfirmButton, EmptyState, PageHeader, PageLoader, StatCard, StatusBadge, issueStatus } from '../components/ui';

export default function ReturnBook() {
  const { isAdmin } = useAuth();
  const { data: issues, loading, reload } = useApi('/issues?status=issued,returned', { initial: [] });
  const [tab, setTab] = useState('issued');
  const [q, setQ] = useState('');

  const rows = useMemo(() => {
    const term = q.toLowerCase();
    return issues
      .filter((i) => i.status === tab)
      .filter((i) => !term || [i.book?.title, i.user?.full_name, i.user?.student_id].some((v) => v?.toLowerCase().includes(term)));
  }, [issues, tab, q]);

  const onLoan = issues.filter((i) => i.status === 'issued');
  const overdue = onLoan.filter((i) => i.is_overdue);

  const doReturn = async (i) => {
    try {
      const r = await api.patch(`/issues/${i.id}/return`);
      toast.success(Number(r.fine_amount) > 0 ? `Returned. Late fine: ${money(r.fine_amount)}` : 'Returned on time — thank you!');
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <>
      <PageHeader
        title={isAdmin ? 'Book Returns' : 'Return Books'}
        subtitle={isAdmin ? 'Receive returned books; late fines are calculated automatically.' : 'See your due dates and return books on time to avoid fines.'}
      />

      <div className="mb-6 grid gap-5 sm:grid-cols-3">
        <StatCard icon={BookCheck} label="Currently on loan" value={onLoan.length} tone="sky" />
        <StatCard icon={AlertTriangle} label="Overdue" value={overdue.length} tone="rose" />
        <StatCard icon={CalendarClock} label="Due in 3 days" value={onLoan.filter((i) => !i.is_overdue && i.days_left <= 3).length} tone="amber" />
      </div>

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex rounded-xl bg-slate-100 p-1">
            {[['issued', 'On loan'], ['returned', 'Returned history']].map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)}
                className={`cursor-pointer rounded-lg px-4 py-1.5 text-sm font-medium ${tab === k ? 'bg-white shadow' : 'text-slate-500'}`}>
                {l}
              </button>
            ))}
          </div>
          {isAdmin && (
            <div className="relative sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input className="input pl-9" placeholder="Search book or student…" value={q} onChange={(e) => setQ(e.target.value)} />
            </div>
          )}
        </div>

        {loading ? <PageLoader /> : !rows.length ? (
          <EmptyState icon={BookCheck} title={tab === 'issued' ? 'No books on loan' : 'No returns yet'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Book</th>{isAdmin && <th>Student</th>}<th>Issued</th><th>Due date</th>
                  <th>{tab === 'issued' ? 'Time left' : 'Returned'}</th><th>Fine</th><th>Status</th>{tab === 'issued' && <th />}
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => (
                  <tr key={i.id} className={i.is_overdue ? 'bg-rose-50/40' : ''}>
                    <td>
                      <div className="flex items-center gap-3">
                        <BookCover book={i.book} className="h-12 w-9 shrink-0 rounded" />
                        <div><p className="font-medium">{i.book?.title}</p><p className="text-xs text-slate-500">{i.book?.author}</p></div>
                      </div>
                    </td>
                    {isAdmin && <td><p className="font-medium">{i.user?.full_name}</p><p className="text-xs text-slate-500">{i.user?.student_id}</p></td>}
                    <td>{date(i.issued_at)}</td>
                    <td>{date(i.due_date)}</td>
                    <td>
                      {tab === 'issued' ? (
                        <span className={i.is_overdue ? 'font-semibold text-rose-600' : 'text-slate-600'}>
                          {i.is_overdue ? `${i.days_overdue}d overdue` : `${i.days_left}d left`}
                        </span>
                      ) : date(i.returned_at)}
                    </td>
                    <td className={i.current_fine > 0 ? 'font-semibold text-rose-600' : 'text-slate-400'}>{money(i.current_fine)}</td>
                    <td><StatusBadge status={issueStatus(i)} /></td>
                    {tab === 'issued' && (
                      <td className="text-right">
                        <ConfirmButton
                          className="btn-primary btn-sm"
                          message={i.current_fine > 0 ? `Return "${i.book?.title}"? A late fine of ${money(i.current_fine)} will be recorded.` : `Return "${i.book?.title}"?`}
                          onConfirm={() => doReturn(i)}
                        >
                          <Undo2 className="h-3.5 w-3.5" /> Return
                        </ConfirmButton>
                      </td>
                    )}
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
