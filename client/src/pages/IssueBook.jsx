import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { BookPlus, Check, Hourglass, Search, Send, X } from 'lucide-react';
import { api, qs } from '../lib/api';
import { useApi } from '../lib/useApi';
import { useAuth } from '../context/AuthContext';
import { date } from '../lib/format';
import BookCover from '../components/BookCover';
import { ConfirmButton, EmptyState, PageHeader, PageLoader, Spinner, StatusBadge, issueStatus } from '../components/ui';

function BookPicker({ value, onChange }) {
  const [term, setTerm] = useState('');
  const [results, setResults] = useState([]);
  useEffect(() => {
    const t = setTimeout(() => {
      api.get(`/books${qs({ search: term, available: 'true', limit: 8 })}`).then((r) => setResults(r.data)).catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [term]);

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
        <input className="input pl-10" placeholder="Search available books…" value={term} onChange={(e) => setTerm(e.target.value)} />
      </div>
      <div className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1">
        {results.map((b) => (
          <button
            type="button"
            key={b.id}
            onClick={() => onChange(b)}
            className={`flex w-full cursor-pointer items-center gap-3 rounded-xl p-2 text-left ring-1 transition ${
              value?.id === b.id ? 'bg-brand-50 ring-brand-400' : 'ring-slate-200 hover:bg-slate-50'
            }`}
          >
            <BookCover book={b} className="h-14 w-10 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{b.title}</p>
              <p className="truncate text-xs text-slate-500">{b.author}</p>
            </div>
            <span className="badge bg-emerald-50 text-emerald-700">{b.available_copies} left</span>
          </button>
        ))}
        {!results.length && <p className="py-6 text-center text-sm text-slate-400">No available books found</p>}
      </div>
    </div>
  );
}

function StudentIssue() {
  const { data: issues, loading, reload } = useApi('/issues?status=requested,issued', { initial: [] });
  const { data: settings } = useApi('/issues/settings');
  const [book, setBook] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await api.post('/issues', { book_id: book.id });
      toast.success('Request sent to the librarian');
      setBook(null);
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (id) => {
    try {
      await api.patch(`/issues/${id}/cancel`);
      toast.success('Request cancelled');
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <>
      <PageHeader title="Request a Book" subtitle="Pick an available book and send a request. The librarian will issue it to you." />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="card p-6 lg:col-span-3">
          <h2 className="mb-4 font-semibold">1. Choose a book</h2>
          <BookPicker value={book} onChange={setBook} />
        </div>
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-6">
            <h2 className="mb-4 font-semibold">2. Confirm request</h2>
            {book ? (
              <div className="flex gap-4">
                <BookCover book={book} className="h-28 w-20 shrink-0 rounded-lg shadow" />
                <div>
                  <p className="font-semibold">{book.title}</p>
                  <p className="text-sm text-slate-500">{book.author}</p>
                  <p className="mt-2 text-xs text-slate-500">Shelf {book.shelf || '—'} · {book.category?.name}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400">Select a book from the list.</p>
            )}
            {settings && (
              <ul className="mt-5 space-y-1 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
                <li>• Loan period: <strong>{settings.loan_days} days</strong> from issue</li>
                <li>• Late fine: <strong>₹{settings.fine_per_day}/day</strong></li>
                <li>• Max books at a time: <strong>{settings.max_active_loans}</strong></li>
              </ul>
            )}
            <button disabled={!book || busy} onClick={submit} className="btn-primary mt-5 w-full">
              {busy ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />} Send request
            </button>
          </div>
        </div>
      </div>

      <div className="card mt-8">
        <div className="border-b border-slate-100 px-6 py-4"><h2 className="font-semibold">My requests & loans</h2></div>
        {loading ? <PageLoader /> : !issues.length ? (
          <EmptyState icon={Hourglass} title="Nothing here yet" text="Your pending requests and issued books appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Book</th><th>Requested</th><th>Issued</th><th>Due date</th><th>Status</th><th /></tr></thead>
              <tbody>
                {issues.map((i) => (
                  <tr key={i.id}>
                    <td className="font-medium">{i.book?.title}</td>
                    <td>{date(i.requested_at)}</td>
                    <td>{date(i.issued_at)}</td>
                    <td>{date(i.due_date)}</td>
                    <td><StatusBadge status={issueStatus(i)} /></td>
                    <td className="text-right">
                      {i.status === 'requested' && (
                        <ConfirmButton className="btn-danger btn-sm" message="Cancel this request?" onConfirm={() => cancel(i.id)}>
                          Cancel
                        </ConfirmButton>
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

function AdminIssue() {
  const { data: requests, loading, reload } = useApi('/issues?status=requested', { initial: [] });
  const [student, setStudent] = useState('');
  const [book, setBook] = useState(null);
  const [busy, setBusy] = useState(false);

  const act = async (id, action) => {
    try {
      await api.patch(`/issues/${id}/${action}`);
      toast.success(action === 'approve' ? 'Book issued' : 'Request rejected');
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const issueDirect = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.post('/issues/direct', { student, book_id: book.id });
      toast.success(`Issued "${r.book.title}" to ${r.user.full_name}`);
      setStudent('');
      setBook(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Book Issue" subtitle="Approve student requests or issue a book directly at the counter." />
      <div className="card">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="font-semibold">Pending requests</h2>
          <span className="badge bg-amber-50 text-amber-700">{requests.length} pending</span>
        </div>
        {loading ? <PageLoader /> : !requests.length ? (
          <EmptyState icon={Check} title="All caught up!" text="There are no pending book requests." />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Student</th><th>Book</th><th>Requested on</th><th className="text-right">Action</th></tr></thead>
              <tbody>
                {requests.map((i) => (
                  <tr key={i.id}>
                    <td><p className="font-medium">{i.user?.full_name}</p><p className="text-xs text-slate-500">{i.user?.student_id}</p></td>
                    <td>
                      <div className="flex items-center gap-3">
                        <BookCover book={i.book} className="h-12 w-9 shrink-0 rounded" />
                        <div><p className="font-medium">{i.book?.title}</p><p className="text-xs text-slate-500">Shelf {i.book?.shelf || '—'}</p></div>
                      </div>
                    </td>
                    <td>{date(i.requested_at)}</td>
                    <td>
                      <div className="flex justify-end gap-2">
                        <button className="btn-success btn-sm" onClick={() => act(i.id, 'approve')}><Check className="h-3.5 w-3.5" /> Issue</button>
                        <ConfirmButton className="btn-danger btn-sm" message="Reject this request?" onConfirm={() => act(i.id, 'reject')}>
                          <X className="h-3.5 w-3.5" /> Reject
                        </ConfirmButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <form onSubmit={issueDirect} className="card mt-8 grid gap-6 p-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-1 flex items-center gap-2 font-semibold"><BookPlus className="h-5 w-5 text-brand-600" /> Issue directly</h2>
          <p className="mb-4 text-sm text-slate-500">For walk-in students at the library counter.</p>
          <label className="label">Student ID or email</label>
          <input required className="input" placeholder="STU2026001 or student@college.edu" value={student} onChange={(e) => setStudent(e.target.value)} />
          {book && (
            <div className="mt-5 flex items-center gap-3 rounded-xl bg-brand-50 p-3">
              <BookCover book={book} className="h-14 w-10 rounded" />
              <div><p className="text-sm font-semibold">{book.title}</p><p className="text-xs text-slate-500">{book.author}</p></div>
            </div>
          )}
          <button disabled={!book || !student || busy} className="btn-primary mt-5 w-full">
            {busy ? <Spinner className="h-4 w-4" /> : <BookPlus className="h-4 w-4" />} Issue book
          </button>
        </div>
        <div>
          <label className="label">Book</label>
          <BookPicker value={book} onChange={setBook} />
        </div>
      </form>
    </>
  );
}

export default function IssueBook() {
  const { isAdmin } = useAuth();
  return isAdmin ? <AdminIssue /> : <StudentIssue />;
}
