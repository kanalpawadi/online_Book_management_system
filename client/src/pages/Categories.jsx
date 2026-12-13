import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApi } from '../lib/useApi';
import CategoryIcon from '../components/CategoryIcon';
import { PageLoader } from '../components/ui';

export default function Categories() {
  const { data: categories, loading } = useApi('/categories', { auth: false, initial: [] });

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <div className="mx-auto mb-12 max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-wider text-amber-500">Explore by subject</p>
        <h1 className="mt-2 font-display text-4xl font-bold">Book Categories</h1>
        <p className="mt-3 text-slate-500">Science, technology, fiction and more — pick a shelf and start exploring.</p>
      </div>
      {loading ? (
        <PageLoader />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map((c, i) => (
            <Link
              key={c.id}
              to={`/books?category=${c.id}`}
              className="group relative animate-fade-up overflow-hidden rounded-3xl p-6 text-white shadow-lg transition duration-300 hover:-translate-y-1 hover:shadow-2xl"
              style={{ background: `linear-gradient(135deg, ${c.color}, ${c.color}cc)`, animationDelay: `${i * 40}ms` }}
            >
              <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/15 transition group-hover:scale-125" />
              <div className="absolute -bottom-10 -right-2 opacity-15">
                <CategoryIcon name={c.icon} className="h-32 w-32" />
              </div>
              <span className="relative grid h-12 w-12 place-items-center rounded-2xl bg-white/20 backdrop-blur">
                <CategoryIcon name={c.icon} className="h-6 w-6" />
              </span>
              <h3 className="relative mt-5 text-xl font-bold text-white">{c.name}</h3>
              <p className="relative mt-1 line-clamp-2 min-h-10 text-sm text-white/85">{c.description}</p>
              <div className="relative mt-5 flex items-center justify-between text-sm font-semibold">
                <span className="rounded-full bg-white/20 px-3 py-1">{c.book_count} books</span>
                <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
