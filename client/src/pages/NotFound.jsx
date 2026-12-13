import { Link } from 'react-router-dom';
import { BookX } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <BookX className="h-16 w-16 text-brand-600" />
      <h1 className="mt-6 font-display text-6xl font-bold">404</h1>
      <p className="mt-2 text-slate-500">This page seems to have been checked out.</p>
      <Link to="/" className="btn-primary mt-8">Back to home</Link>
    </div>
  );
}
