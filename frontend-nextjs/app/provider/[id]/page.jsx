'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useSelector } from 'react-redux';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { userAPI, reviewAPI, messageAPI } from '@/services/api';

export default function ProviderProfilePage() {
  const { id }    = useParams();
  const router    = useRouter();
  const { user, isAuthenticated } = useSelector(s => s.auth);
  const [provider,  setProvider]  = useState(null);
  const [reviews,   setReviews]   = useState([]);
  const [rating,    setRating]    = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [contacting,setContacting]= useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([
      userAPI.getProvider(id),
      reviewAPI.getProviderReviews(id, { limit: 10 }).catch(() => ({ data: [] })),
      reviewAPI.getProviderRating(id).catch(() => ({ data: null })),
    ]).then(([pRes, rRes, ratRes]) => {
      setProvider(pRes.data);
      setReviews(rRes.data || []);
      setRating(ratRes.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  const contact = async () => {
    if (!isAuthenticated) { router.push('/login'); return; }
    setContacting(true);
    try {
      const conv = await messageAPI.createConversation({ participant_1: user.id, participant_2: provider.user_id });
      router.push('/messages');
    } catch {
      router.push('/messages');
    } finally {
      setContacting(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!provider) return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <div className="pt-20 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-on-surface-variant mb-4">Prestataire introuvable</p>
          <Link href="/search" className="btn-primary">Retour à la recherche</Link>
        </div>
      </div>
    </div>
  );

  const initials = (provider.full_name || provider.user_name || 'P').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <div className="pt-16">
        {/* Hero */}
        <div className="bg-sidebar py-12 px-6">
          <div className="max-w-container mx-auto">
            <div className="flex items-start gap-8">
              {provider.avatar_url ? (
                <img src={provider.avatar_url} alt={provider.full_name} className="w-24 h-24 rounded-2xl object-cover ring-4 ring-white/20 shadow-xl" />
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-white text-3xl font-black shadow-xl">{initials}</div>
              )}
              <div className="flex-1">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <h1 className="font-display text-2xl font-black text-white">{provider.full_name || provider.user_name}</h1>
                      {provider.verified && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary/20 border border-secondary/30 text-secondary text-xs font-bold">
                          <span className="material-symbols-outlined text-xs fill-icon">verified</span>Certifié
                        </span>
                      )}
                    </div>
                    <p className="text-white/80 text-lg mb-2">{provider.title}</p>
                    {provider.city && (
                      <p className="text-white/60 text-sm flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-sm">location_on</span>{provider.city}
                      </p>
                    )}
                  </div>
                  <button onClick={contact} disabled={contacting}
                    className="flex items-center gap-2 px-6 py-3 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary-light transition-colors shadow-lg shrink-0 disabled:opacity-60">
                    {contacting ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <span className="material-symbols-outlined text-base">chat</span>}
                    Contacter
                  </button>
                </div>

                <div className="flex items-center gap-6 mt-4">
                  {rating && (
                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center gap-0.5">
                        {[1,2,3,4,5].map(s => (
                          <span key={s} className="material-symbols-outlined text-sm" style={{ fontVariationSettings: s <= Math.round(rating.average || 0) ? "'FILL' 1" : "'FILL' 0", color: s <= Math.round(rating.average || 0) ? '#f59e0b' : 'rgba(255,255,255,0.3)' }}>star</span>
                        ))}
                      </div>
                      <span className="text-white font-bold text-sm">{Number(rating.average || 0).toFixed(1)}</span>
                      <span className="text-white/60 text-xs">({rating.total || 0} avis)</span>
                    </div>
                  )}
                  {provider.hourly_rate && (
                    <div className="flex items-center gap-1.5 text-white/80">
                      <span className="material-symbols-outlined text-sm">payments</span>
                      <span className="text-sm font-semibold">{Number(provider.hourly_rate).toLocaleString('fr-FR')} FCFA/h</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="max-w-container mx-auto px-6 py-10">
          <div className="grid grid-cols-3 gap-8">
            <div className="col-span-2 space-y-6">
              {/* Bio */}
              {provider.bio && (
                <div className="card p-6">
                  <h2 className="font-display font-bold text-on-surface mb-3">À propos</h2>
                  <p className="text-on-surface-variant leading-relaxed">{provider.bio}</p>
                </div>
              )}

              {/* Reviews */}
              {reviews.length > 0 && (
                <div className="card p-6">
                  <h2 className="font-display font-bold text-on-surface mb-5">Avis clients ({reviews.length})</h2>
                  <div className="space-y-4">
                    {reviews.map(r => (
                      <div key={r.id} className="pb-4 border-b border-outline last:border-0">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="flex items-center gap-0.5">
                            {[1,2,3,4,5].map(s => (
                              <span key={s} className={`material-symbols-outlined text-sm ${s <= r.rating ? 'text-amber-400' : 'text-outline-variant'}`}
                                style={{ fontVariationSettings: s <= r.rating ? "'FILL' 1" : "'FILL' 0" }}>star</span>
                            ))}
                          </div>
                          <span className="text-xs text-on-surface-variant">{r.created_at ? new Date(r.created_at).toLocaleDateString('fr-FR') : ''}</span>
                        </div>
                        <p className="text-sm text-on-surface-variant">{r.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sidebar info */}
            <div className="space-y-5">
              <div className="card p-5">
                <h3 className="font-bold text-on-surface mb-4">Informations</h3>
                <dl className="space-y-3">
                  {provider.phone && <div><dt className="label mb-0.5">Téléphone</dt><dd className="text-sm text-on-surface">{provider.phone}</dd></div>}
                  {provider.website && <div><dt className="label mb-0.5">Site web</dt><dd className="text-sm"><a href={provider.website} target="_blank" rel="noreferrer" className="text-teal hover:underline">{provider.website}</a></dd></div>}
                  {provider.category && <div><dt className="label mb-0.5">Catégorie</dt><dd className="text-sm text-on-surface">{provider.category}</dd></div>}
                </dl>
              </div>

              <button onClick={contact} disabled={contacting}
                className="w-full flex items-center justify-center gap-2 px-5 py-3.5 bg-secondary text-white rounded-xl font-bold text-sm hover:bg-secondary-light transition-colors disabled:opacity-60">
                {contacting ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <span className="material-symbols-outlined text-base">chat</span>}
                Envoyer un message
              </button>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
