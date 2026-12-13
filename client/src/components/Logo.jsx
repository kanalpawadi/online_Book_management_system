import { Link } from 'react-router-dom';
import { LibraryBig } from 'lucide-react';

export default function Logo({ light = false }) {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-lg shadow-brand-600/30">
        <LibraryBig className="h-5 w-5" />
      </span>
      <span className={`font-display text-xl font-bold ${light ? 'text-white' : 'text-slate-900'}`}>
        Book<span className="text-amber-500">Nest</span>
      </span>
    </Link>
  );
}
