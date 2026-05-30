import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 rounded-3xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
          <span className="material-symbols-outlined text-primary text-4xl">search_off</span>
        </div>
        <h1 className="font-display text-6xl font-black text-primary mb-2">404</h1>
        <h2 className="font-display text-2xl font-bold text-on-surface mb-3">Page introuvable</h2>
        <p className="text-on-surface-variant mb-8">
          La page que vous cherchez n'existe pas ou a été déplacée.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link href="/"
            className="px-6 py-3 bg-primary text-white rounded-xl font-semibold text-sm hover:bg-primary-light transition-colors">
            Retour à l'accueil
          </Link>
          <Link href="/search"
            className="px-6 py-3 border border-outline text-on-surface rounded-xl font-semibold text-sm hover:bg-surface-secondary transition-colors">
            Chercher un service
          </Link>
        </div>
      </div>
    </div>
  );
}
