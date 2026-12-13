import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BookmarkPlus, Check } from 'lucide-react';
import BookCover from './BookCover';
import { Spinner } from './ui';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export default function BookCard({ book, onRequested }) {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const available = book.available_copies > 0;

  const request = async () => {
    if (!user) return navigate('/login', { state: { from: '/books' } });
    setBusy(true);
    try {
      await api.post('/issues', { book_id: book.id });
      setDone(true);
      toast.success(`Requested "${book.title}". The librarian will approve it soon.`);
      onRequested?.();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="group card flex animate-fade-up flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-900/5">
      <div className="relative aspect-[3/4] overflow-hidden bg-slate-100">
        <BookCover book={book} className="h-full w-full transition duration-500 group-hover:scale-105" />
        <span
          className={`badge absolute left-3 top-3 shadow ${available ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}
        >
          {available ? `${book.available_copies} available` : 'Out of stock'}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        {book.category && (
          <span className="mb-1 text-xs font-semibold uppercase tracking-wide" style={{ color: book.category.color }}>
            {book.category.name}
          </span>
        )}
        <h3 className="line-clamp-2 font-semibold leading-snug text-slate-900">{book.title}</h3>
        <p className="mt-0.5 line-clamp-1 text-sm text-slate-500">{book.author}</p>
        {!isAdmin && (
          <button
            onClick={request}
            disabled={!available || busy || done}
            className={`mt-4 w-full ${done ? 'btn-success' : 'btn-primary'} btn-sm py-2`}
          >
            {busy ? <Spinner className="h-4 w-4" /> : done ? <Check className="h-4 w-4" /> : <BookmarkPlus className="h-4 w-4" />}
            {done ? 'Requested' : available ? 'Request Book' : 'Unavailable'}
          </button>
        )}
      </div>
    </div>
  );
}
