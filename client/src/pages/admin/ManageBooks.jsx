import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api, qs } from '../../lib/api';
import { useApi } from '../../lib/useApi';
import BookCover from '../../components/BookCover';
import { ConfirmButton, EmptyState, Modal, PageHeader, PageLoader, Spinner } from '../../components/ui';

const FIELDS = ['title', 'author', 'isbn', 'category_id', 'publisher', 'published_year', 'shelf', 'total_copies', 'cover_url', 'description'];
const EMPTY = { title: '', author: '', isbn: '', category_id: '', publisher: '', published_year: '', shelf: '', total_copies: 1, cover_url: '', description: '' };

function BookForm({ initial, categories, onSaved }) {
  const [form, setForm] = useState(() => {
    const f = { ...EMPTY };
    FIELDS.forEach((k) => initial?.[k] !== undefined && initial[k] !== null && (f[k] = initial[k]));
    return f;
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...form, total_copies: Number(form.total_copies) };
      if (initial?.id) await api.put(`/books/${initial.id}`, body);
      else await api.post('/books', body);
      toast.success(initial?.id ? 'Book updated' : 'Book added');
      onSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><label className="label">Title *</label><input required className="input" value={form.title} onChange={set('title')} /></div>
      <div><label className="label">Author *</label><input required className="input" value={form.author} onChange={set('author')} /></div>
      <div><label className="label">ISBN</label><input className="input" value={form.isbn} onChange={set('isbn')} /></div>
      <div>
        <label className="label">Category</label>
        <select className="input" value={form.category_id} onChange={set('category_id')}>
          <option value="">— None —</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label">Total copies *</label>
        <input required type="number" min="0" className="input" value={form.total_copies} onChange={set('total_copies')} />
      </div>
      <div><label className="label">Publisher</label><input className="input" value={form.publisher} onChange={set('publisher')} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Year</label><input type="number" className="input" value={form.published_year} onChange={set('published_year')} /></div>
        <div><label className="label">Shelf</label><input className="input" value={form.shelf} onChange={set('shelf')} /></div>
      </div>
      <div className="sm:col-span-2">
        <label className="label">Cover image URL</label>
        <input className="input" placeholder="https://…  (leave empty to auto-generate a cover)" value={form.cover_url} onChange={set('cover_url')} />
        {!form.cover_url && form.isbn && (
          <button
            type="button"
            className="mt-1 cursor-pointer text-xs font-medium text-brand-600"
            onClick={() => setForm({ ...form, cover_url: `https://covers.openlibrary.org/b/isbn/${form.isbn}-L.jpg?default=false` })}
          >
            Use Open Library cover for this ISBN
          </button>
        )}
      </div>
      <div className="sm:col-span-2">
        <label className="label">Description</label>
        <textarea rows={3} className="input resize-none" value={form.description} onChange={set('description')} />
      </div>
      <button disabled={busy} className="btn-primary sm:col-span-2">
        {busy && <Spinner className="h-4 w-4" />} {initial?.id ? 'Save changes' : 'Add book'}
      </button>
    </form>
  );
}

export default function ManageBooks() {
  const [term, setTerm] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [editing, setEditing] = useState(null); // null = closed, {} = new, book = edit
  const { data: categories } = useApi('/categories', { initial: [] });
  const { data, loading, reload } = useApi(`/books${qs({ search, category, limit: 100 })}`);

  useEffect(() => {
    const t = setTimeout(() => setSearch(term), 300);
    return () => clearTimeout(t);
  }, [term]);

  const remove = async (b) => {
    try {
      await api.del(`/books/${b.id}`);
      toast.success('Book deleted');
      reload();
    } catch (e) {
      toast.error(e.message);
    }
  };

  return (
    <>
      <PageHeader
        title="Manage Books"
        subtitle={data ? `${data.total} titles in the catalogue` : 'All books and availability'}
        actions={<button className="btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Add new book</button>}
      />
      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input className="input pl-9" placeholder="Search title, author, ISBN…" value={term} onChange={(e) => setTerm(e.target.value)} />
          </div>
          <select className="input sm:w-56" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        {loading && !data ? (
          <PageLoader />
        ) : !data?.data.length ? (
          <EmptyState title="No books found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr><th>Book</th><th>Category</th><th>ISBN</th><th>Shelf</th><th>Copies</th><th>Status</th><th className="text-right">Actions</th></tr>
              </thead>
              <tbody>
                {data.data.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <BookCover book={b} className="h-14 w-10 shrink-0 rounded-md" />
                        <div className="min-w-0"><p className="font-semibold">{b.title}</p><p className="text-xs text-slate-500">{b.author}</p></div>
                      </div>
                    </td>
                    <td>
                      {b.category ? <span className="badge text-white" style={{ background: b.category.color }}>{b.category.name}</span> : '—'}
                    </td>
                    <td className="font-mono text-xs">{b.isbn || '—'}</td>
                    <td>{b.shelf || '—'}</td>
                    <td><span className="font-semibold">{b.available_copies}</span><span className="text-slate-400"> / {b.total_copies}</span></td>
                    <td>
                      <span className={`badge ${b.available_copies ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
                        {b.available_copies ? 'Available' : 'All issued'}
                      </span>
                    </td>
                    <td>
                      <div className="flex justify-end gap-2">
                        <button className="btn-ghost btn-sm" onClick={() => setEditing(b)} aria-label="Edit"><Pencil className="h-3.5 w-3.5" /></button>
                        <ConfirmButton className="btn-danger btn-sm" message={`Delete "${b.title}"? This cannot be undone.`} onConfirm={() => remove(b)}>
                          <Trash2 className="h-3.5 w-3.5" />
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

      <Modal wide open={editing !== null} onClose={() => setEditing(null)} title={editing?.id ? 'Edit book' : 'Add new book'}>
        {editing !== null && (
          <BookForm
            key={editing.id || 'new'}
            initial={editing}
            categories={categories}
            onSaved={() => {
              setEditing(null);
              reload();
            }}
          />
        )}
      </Modal>
    </>
  );
}
