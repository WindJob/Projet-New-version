'use client';
import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { userAPI, categoryAPI } from '@/services/api';

function SearchContent() {
  const searchParams = useSearchParams();
  const router       = useRouter();
  const [providers,   setProviders]   = useState([]);
  const [categories,  setCategories]  = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [query,       setQuery]       = useState(searchParams.get('q') || '');
  const [category,    setCategory]    = useState(searchParams.get('category') || '');
  const [city,        setCity]        = useState(searchParams.get('city') || '');
  const [minRating,   setMinRating]   = useState(0);

  useEffect(() => {
    categoryAPI.getCategories().then(r => setCategories(r.data || [])).catch(() => {});
  }, []);

  const search = () => {
    setLoading(true);
    const params = {};
    if (query)     params.q        = query;
    if (category)  params.category = category;
    if (city)      params.city     = city;
    if (minRating) params.min_rating = minRating;
    userAPI.searchProviders(params)
      .then(r => setProviders(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { search(); }, []);

  const handleSearch = (e) => { e.preventDefault(); search(); };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-16">
        {/* Search bar */}
        <div className="bg-sidebar py-8 px-6">
          <div className="max-w-container mx-auto">
            <form onSubmit={handleSearch}>
              <div className="flex gap-0 bg-white rounded-xl overflow-hidden shadow-hero max-w-3xl mx-auto">
                <div className="relative flex-1">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">search</span>
                  <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Quel service cherchez-vous ?" className="w-full pl-12 pr-4 py-4 text-sm focus:outline-none border-0" />
                </div>
                <div className="w-px bg-outline" />
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-sm">location_on</span>
                  <input value={city} onChange={e => setCity(e.target.value)} placeholder="Ville" className="pl-9 pr-4 py-4 text-sm focus:outline-none border-0 w-36" />
                </div>
                <button type="submit" className="px-8 py-4 bg-secondary text-white font-bold text-sm hover:bg-secondary-light transition-colors flex items-center gap-2 shrink-0">
                  <span className="material-symbols-outlined text-base">search</span>Rechercher
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="max-w-container mx-auto px-6 py-8">
          <div className="flex gap-6">
            {/* Filters */}
            <aside className="w-64 shrink-0">
              <div className="card p-5">
                <h2 className="font-bold text-on-surface mb-4">Filtres</h2>
                <div className="space-y-4">
                  <div>
                    <label className="label">Catégorie</label>
                    <select value={category} onChange={e => setCategory(e.target.value)} className="input-field text-sm py-2.5 appearance-none">
                      <option value="">Toutes catégories</option>
                      {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Note minimum</label>
                    <div className="flex items-center gap-2">
                      {[0, 3, 4, 4.5].map(r => (
                        <button key={r} onClick={() => setMinRating(r)}
                          className={`flex-1 py-2 rounded-lg text-xs font-semibold border transition-all ${minRating === r ? 'bg-primary text-white border-primary' : 'bg-white border-outline text-on-surface-variant hover:text-on-surface'}`}>
                          {r === 0 ? 'Tous' : `${r}★`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button onClick={search} className="w-full py-2.5 bg-secondary text-white rounded-xl text-sm font-bold hover:bg-secondary-light transition-colors">
                    Appliquer
                  </button>
                </div>
              </div>
            </aside>

            {/* Results */}
            <div className="flex-1">
              <div className="flex items-center justify-between mb-5">
                <p className="text-sm text-on-surface-variant">
                  {loading ? 'Recherche en cours…' : `${providers.length} prestataire${providers.length !== 1 ? 's' : ''} trouvé${providers.length !== 1 ? 's' : ''}`}
                </p>
              </div>

              {loading ? (
                <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
              ) : providers.length === 0 ? (
                <div className="card p-16 text-center">
                  <span className="material-symbols-outlined text-5xl text-on-surface-variant/20 block mb-4">person_search</span>
                  <p className="text-on-surface-variant font-semibold mb-2">Aucun prestataire trouvé</p>
                  <p className="text-sm text-on-surface-variant/60">Essayez de modifier vos critères de recherche</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-5">
                  {providers.map(p => (
                    <Link key={p.id} href={`/provider/${p.id}`}
                      className="card p-5 hover:shadow-card-md transition-all hover:-translate-y-0.5">
                      <div className="flex items-start gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-primary flex items-center justify-center text-white font-black text-xl shrink-0">
                          {(p.full_name || p.user_name || 'P')[0]?.toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <h3 className="font-bold text-on-surface truncate">{p.full_name || p.user_name}</h3>
                            {p.verified && <span className="badge-verified shrink-0">Vérifié</span>}
                          </div>
                          <p className="text-sm text-on-surface-variant truncate">{p.title}</p>
                          {p.city && <p className="text-xs text-on-surface-variant mt-1 flex items-center gap-1"><span className="material-symbols-outlined text-xs">location_on</span>{p.city}</p>}
                          {p.rating > 0 && (
                            <div className="flex items-center gap-1 mt-2">
                              <span className="material-symbols-outlined text-amber-400 text-sm fill-icon">star</span>
                              <span className="text-sm font-semibold text-on-surface">{Number(p.rating).toFixed(1)}</span>
                              <span className="text-xs text-on-surface-variant">({p.total_reviews || 0} avis)</span>
                            </div>
                          )}
                          {p.hourly_rate && <p className="text-sm font-bold text-secondary mt-2">{Number(p.hourly_rate).toLocaleString('fr-FR')} FCFA/h</p>}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>}>
      <SearchContent />
    </Suspense>
  );
}
