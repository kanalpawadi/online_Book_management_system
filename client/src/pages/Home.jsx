import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookCheck, BookOpen, Clock, Library, Search, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { api } from '../lib/api';
import BookCard from '../components/BookCard';
import BookCover from '../components/BookCover';
import CategoryIcon from '../components/CategoryIcon';

export default function Home() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get('/books?sort=newest&limit=8', { auth: false }).then((r) => setBooks(r.data)).catch(() => {});
    api.get('/categories', { auth: false }).then(setCategories).catch(() => {});
    api.get('/stats/public', { auth: false }).then(setStats).catch(() => {});
  }, []);

  const onSearch = (e) => {
    e.preventDefault();
    navigate(`/books?search=${encodeURIComponent(search)}`);
  };

  const heroBooks = books.slice(0, 3);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-amber-50 via-rose-50 to-brand-50">
        <div className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-amber-200/40 blur-3xl" />
        <div className="absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-brand-200/50 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div className="animate-fade-up">
            <span className="badge bg-white/80 py-1 text-brand-700 shadow-sm ring-1 ring-brand-100">
              <Sparkles className="h-3.5 w-3.5" /> Your campus library, now online
            </span>
            <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.1] sm:text-6xl">
              Let&apos;s turn a <span className="text-brand-600">new chapter</span> with a new{' '}
              <span className="relative whitespace-nowrap text-amber-500">
                book
                <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 200 12" fill="none">
                  <path d="M2 9C50 3 150 3 198 9" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-slate-600">
              Search thousands of titles, request books in a click, track due dates and fines — all from your personal dashboard.
            </p>
            <form onSubmit={onSearch} className="mt-8 flex max-w-lg gap-2 rounded-2xl bg-white p-2 shadow-xl shadow-brand-900/5 ring-1 ring-slate-200">
              <div className="flex flex-1 items-center gap-2 px-3">
                <Search className="h-5 w-5 text-slate-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by title, author or ISBN…"
                  className="w-full bg-transparent py-2 text-sm outline-none"
                />
              </div>
              <button className="btn-primary">Search</button>
            </form>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="btn-accent px-6 py-3">
                Become a Member <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/books" className="btn-ghost px-6 py-3">Explore Books</Link>
            </div>
          </div>

          <div className="relative hidden h-[460px] lg:block">
            {heroBooks.map((b, i) => (
              <div
                key={b.id}
                className="absolute w-52 overflow-hidden rounded-2xl shadow-2xl ring-4 ring-white transition duration-500 hover:z-10 hover:scale-105"
                style={{
                  left: `${10 + i * 26}%`,
                  top: `${[12, 0, 18][i]}%`,
                  transform: `rotate(${[-8, 2, 10][i]}deg)`,
                }}
              >
                <BookCover book={b} className="aspect-[3/4] w-full" />
              </div>
            ))}
            <div className="absolute bottom-6 left-4 flex items-center gap-3 rounded-2xl bg-white/90 p-4 shadow-xl backdrop-blur">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-100 text-emerald-600">
                <BookCheck className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Books borrowed</p>
                <p className="text-lg font-bold">{stats?.loans ?? '—'}+</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mx-auto -mt-8 max-w-6xl px-4 sm:px-6">
        <div className="card relative grid grid-cols-2 divide-slate-100 p-2 md:grid-cols-4 md:divide-x">
          {[
            { icon: BookOpen, label: 'Book titles', value: stats?.titles },
            { icon: Library, label: 'Total copies', value: stats?.copies },
            { icon: Sparkles, label: 'Categories', value: stats?.categories },
            { icon: Users, label: 'Members', value: stats?.members },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3 p-4">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{value ?? '—'}</p>
                <p className="text-xs text-slate-500">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-amber-500">Browse by genre</p>
            <h2 className="mt-1 font-display text-3xl font-bold">Popular Categories</h2>
          </div>
          <Link to="/categories" className="hidden items-center gap-1 text-sm font-semibold text-brand-600 hover:gap-2 sm:flex">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {categories.slice(0, 10).map((c) => (
            <Link
              key={c.id}
              to={`/books?category=${c.id}`}
              className="group card flex items-center gap-3 p-4 transition hover:-translate-y-1 hover:shadow-lg"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-white" style={{ background: c.color }}>
                <CategoryIcon name={c.icon} className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{c.name}</p>
                <p className="text-xs text-slate-500">{c.book_count} books</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-amber-500">Fresh on the shelf</p>
              <h2 className="mt-1 font-display text-3xl font-bold">Featured Books</h2>
            </div>
            <Link to="/books" className="flex items-center gap-1 text-sm font-semibold text-brand-600 hover:gap-2">
              See all books <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {books.map((b) => <BookCard key={b.id} book={b} />)}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <div className="mx-auto mb-12 max-w-xl text-center">
          <p className="text-sm font-semibold uppercase tracking-wider text-amber-500">Simple & fast</p>
          <h2 className="mt-1 font-display text-3xl font-bold">How BookNest works</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            { icon: Search, title: 'Find your book', text: 'Search the catalogue or browse by category and check live availability.' },
            { icon: ShieldCheck, title: 'Request & collect', text: 'Send a request in one click; the librarian approves and issues it to you.' },
            { icon: Clock, title: 'Track & return', text: 'See due dates, get overdue alerts and return on time to avoid fines.' },
          ].map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="card relative p-7">
              <span className="absolute right-6 top-5 font-display text-5xl font-bold text-slate-100">0{i + 1}</span>
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-lg">
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-600 to-violet-600 p-10 text-center text-white sm:p-14">
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" />
          <div className="absolute -bottom-16 left-10 h-40 w-40 rounded-full bg-amber-400/20" />
          <h2 className="relative font-display text-3xl font-bold text-white sm:text-4xl">Ready to start reading?</h2>
          <p className="relative mx-auto mt-3 max-w-md text-brand-100">Create your free student account and borrow your first book today.</p>
          <Link to="/register" className="btn-accent relative mt-8 px-8 py-3">
            Create account <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
