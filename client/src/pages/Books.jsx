import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, LayoutGrid, List, Search, SearchX } from 'lucide-react';
import { qs } from '../lib/api';
import { useApi } from '../lib/useApi';
import BookCard from '../components/BookCard';
import BookCover from '../components/BookCover';
import { EmptyState, PageLoader } from '../components/ui';

export default function Books() {
  const [params, setParams] = useSearchParams();
  const [term, setTerm] = useState(params.get('search') || '');
  const [view, setView] = useState('grid');
  const search = params.get('search') || '';
  const category = params.get('category') || '';
  const available = params.get('available') || '';
  const page = Number(params.get('page') || 1);

  const { data: categories } = useApi('/categories', { auth: false, initial: [] });
  const { data, loading, error, reload } = useApi(`/books${qs({ search, category, available, page, limit: 12 })}`);

  const update = (patch) => {
    const next = { ...Object.fromEntries(params), page: 1, ...patch };
    Object.keys(next).forEach((k) => {
      if (next[k] === '' || (k === 'page' && Number(next[k]) === 1)) delete next[k];
    });
    setParams(next);
  };

  // Debounced search-as-you-type
  useEffect(() => {
    const t = setTimeout(() => term !== search && update({ search: term }), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 rounded-3xl bg-gradient-to-r from-brand-600 to-violet-600 p-8 text-white sm:p-10">
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">Books Catalogue</h1>
        <p className="mt-2 text-brand-100">Browse every title in the library and check live availability.</p>
        <div className="mt-6 flex max-w-xl items-center gap-2 rounded-2xl bg-white p-2">
          <Search className="ml-2 h-5 w-5 text-slate-400" />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search title, author or ISBN…"
            className="w-full bg-transparent py-2 text-sm text-slate-800 outline-none"
          />
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <select className="input w-auto" value={category} onChange={(e) => update({ category: e.target.value })}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm ring-1 ring-slate-200">
            <input type="checkbox" className="accent-brand-600" checked={available === 'true'}
              onChange={(e) => update({ available: e.target.checked ? 'true' : '' })} />
            Available only
          </label>
          {data && <span className="text-sm text-slate-500">{data.total} books found</span>}
        </div>
        <div className="flex rounded-xl bg-white p-1 ring-1 ring-slate-200">
          {[['grid', LayoutGrid], ['list', List]].map(([v, Icon]) => (
            <button key={v} onClick={() => setView(v)}
              className={`rounded-lg p-2 ${view === v ? 'bg-brand-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>
              <Icon className="h-4 w-4" />
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <div className="card"><EmptyState icon={SearchX} title="Could not load books" text={error} /></div>
      ) : !data?.data.length ? (
        <div className="card"><EmptyState icon={SearchX} title="No books match your filters" text="Try a different search or category." /></div>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {data.data.map((b) => <BookCard key={b.id} book={b} onRequested={reload} />)}
        </div>
      ) : (
        <div className="card table-wrap overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr><th>Book</th><th>Category</th><th>ISBN</th><th>Shelf</th><th>Availability</th></tr>
            </thead>
            <tbody>
              {data.data.map((b) => (
                <tr key={b.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <BookCover book={b} className="h-14 w-10 shrink-0 rounded-md" />
                      <div><p className="font-semibold">{b.title}</p><p className="text-xs text-slate-500">{b.author}</p></div>
                    </div>
                  </td>
                  <td>{b.category?.name || '—'}</td>
                  <td className="font-mono text-xs">{b.isbn || '—'}</td>
                  <td>{b.shelf || '—'}</td>
                  <td>
                    <span className={`badge ${b.available_copies ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                      {b.available_copies}/{b.total_copies} available
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.pages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-2">
          <button className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>
          <span className="px-3 text-sm text-slate-500">Page {page} of {data.pages}</span>
          <button className="btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => update({ page: page + 1 })}>
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
