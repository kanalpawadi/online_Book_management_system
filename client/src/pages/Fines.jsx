import { useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, BadgeCheck, CheckCircle2, Info, Receipt, Wallet } from 'lucide-react';
import { api } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useAuth } from '../context/AuthContext';
import { date, money } from '../lib/format';
import { ConfirmButton, EmptyState, Modal, PageHeader, PageLoader, StatCard, StatusBadge } from '../components/ui';

export default function Fines() {
  const { isAdmin } = useAuth();
  const { data, loading, reload } = useApi('/issues/fines');
  const [detail, setDetail] = useState(null);

  if (loading || !data) return <PageLoader />;
  const { data: rows, summary } = data;

  const pay = async (id) => {
    try {
      await api.patch(`/issues/${id}/pay-fine`);
      toast.success('Fine marked as paid');
      setDetail(null);
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const fineStatus = (i) => (i.status === 'issued' ? 'overdue' : i.fine_paid ? 'paid' : 'unpaid');

  return (
    <>
      <PageHeader title="Fine Details" subtitle="Overdue books and fine records." />

      <div className="mb-6 grid gap-5 sm:grid-cols-3">
        <StatCard icon={Wallet} label="Outstanding fines" value={money(summary.outstanding)} tone="rose" />
        <StatCard icon={AlertTriangle} label="Overdue books" value={summary.overdue_count} tone="amber" />
        <StatCard icon={BadgeCheck} label="Fines paid" value={money(summary.collected)} tone="emerald" />
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-2xl bg-brand-50 p-4 text-sm text-brand-900 ring-1 ring-brand-100">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          A fine of <strong>{money(summary.fine_per_day)} per day</strong> is charged for each day a book is kept past its due date.
          Fines on books still on loan keep growing until the book is returned.
          {!isAdmin && ' Pay at the library counter; the librarian will mark it as paid.'}
        </p>
      </div>

      <div className="card">
        {!rows.length ? (
          <EmptyState icon={CheckCircle2} title="No fines 🎉" text="There are no overdue books or fines on record." />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Book</th>{isAdmin && <th>Student</th>}<th>Due date</th><th>Returned</th><th>Days late</th><th>Fine</th><th>Status</th><th />
                </tr>
              </thead>
              <tbody>
                {rows.map((i) => {
                  const late = i.status === 'issued' ? i.days_overdue : Math.round(Number(i.fine_amount) / summary.fine_per_day);
                  return (
                    <tr key={i.id}>
                      <td className="font-medium">{i.book?.title}</td>
                      {isAdmin && <td><p className="font-medium">{i.user?.full_name}</p><p className="text-xs text-slate-500">{i.user?.student_id}</p></td>}
                      <td>{date(i.due_date)}</td>
                      <td>{i.returned_at ? date(i.returned_at) : <span className="text-amber-600">Not yet</span>}</td>
                      <td>{late}</td>
                      <td className="font-semibold text-rose-600">{money(i.current_fine)}</td>
                      <td><StatusBadge status={fineStatus(i)} /></td>
                      <td className="text-right">
                        <button className="btn-ghost btn-sm" onClick={() => setDetail({ ...i, late })}>
                          <Receipt className="h-3.5 w-3.5" /> Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title="Fine receipt">
        {detail && (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="font-semibold">{detail.book?.title}</p>
              <p className="text-sm text-slate-500">{detail.book?.author}</p>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              {isAdmin && <><dt className="text-slate-500">Student</dt><dd className="font-medium">{detail.user?.full_name} ({detail.user?.student_id})</dd></>}
              <dt className="text-slate-500">Issued on</dt><dd>{date(detail.issued_at)}</dd>
              <dt className="text-slate-500">Due date</dt><dd>{date(detail.due_date)}</dd>
              <dt className="text-slate-500">Returned</dt><dd>{date(detail.returned_at)}</dd>
              <dt className="text-slate-500">Days late</dt><dd>{detail.late} × {money(summary.fine_per_day)}</dd>
              <dt className="text-slate-500">Total fine</dt><dd className="text-lg font-bold text-rose-600">{money(detail.current_fine)}</dd>
              <dt className="text-slate-500">Status</dt><dd><StatusBadge status={fineStatus(detail)} /></dd>
            </dl>
            {isAdmin && detail.status === 'returned' && !detail.fine_paid && (
              <ConfirmButton className="btn-primary w-full" message={`Mark ${money(detail.current_fine)} as received?`} onConfirm={() => pay(detail.id)}>
                <CheckCircle2 className="h-4 w-4" /> Mark as paid
              </ConfirmButton>
            )}
            {detail.status === 'issued' && (
              <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">This book is still on loan; the fine is finalised when it is returned.</p>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
