import Logo from '../components/Logo';

/** Split-screen wrapper shared by Login and Register. */
export default function AuthShell({ side, children, tone = 'amber' }) {
  const bg = tone === 'amber' ? 'from-amber-400 via-orange-500 to-rose-500' : 'from-brand-600 via-violet-600 to-fuchsia-600';
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className={`relative hidden overflow-hidden bg-gradient-to-br p-12 text-white lg:flex lg:flex-col lg:justify-between ${bg}`}>
        <div className="absolute inset-0 opacity-20 [background-image:repeating-linear-gradient(90deg,transparent_0_38px,rgba(255,255,255,.5)_38px_40px)]" />
        <div className="relative"><Logo light /></div>
        <div className="relative">{side}</div>
        <p className="relative text-sm text-white/70">© {new Date().getFullYear()} BookNest Library</p>
      </div>
      <div className="flex items-center justify-center bg-white px-4 py-12 sm:px-8">
        <div className="w-full max-w-md animate-fade-up">
          <div className="mb-8 lg:hidden"><Logo /></div>
          {children}
        </div>
      </div>
    </div>
  );
}
