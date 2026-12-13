import { useState } from 'react';
import { BookOpen } from 'lucide-react';

const GRADIENTS = [
  'from-indigo-500 to-purple-600',
  'from-amber-400 to-rose-500',
  'from-emerald-400 to-cyan-600',
  'from-sky-500 to-indigo-600',
  'from-pink-500 to-orange-400',
  'from-teal-500 to-lime-500',
];

export default function BookCover({ book, className = '' }) {
  const [failed, setFailed] = useState(false);
  const g = GRADIENTS[(book?.id || 0) % GRADIENTS.length];

  if (book?.cover_url && !failed) {
    return (
      <img
        src={book.cover_url}
        alt={book.title}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`object-cover ${className}`}
      />
    );
  }
  return (
    <div className={`flex flex-col justify-between bg-gradient-to-br p-3 text-white ${g} ${className}`}>
      <BookOpen className="h-5 w-5 opacity-80" />
      <div>
        <p className="line-clamp-3 font-display text-sm font-bold leading-tight">{book?.title}</p>
        <p className="mt-1 line-clamp-1 text-[10px] opacity-80">{book?.author}</p>
      </div>
    </div>
  );
}
