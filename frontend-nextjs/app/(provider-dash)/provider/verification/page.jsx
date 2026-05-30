'use client';
import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { verificationAPI } from '@/services/api';

export default function ProviderVerification() {
  const { user }  = useSelector(s => s.auth);
  const [summary, setSummary] = useState(null);
  const [docs,    setDocs]    = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    Promise.all([
      verificationAPI.getSummary(user.id).catch(() => ({ data: null })),
      verificationAPI.getDocuments(user.id).catch(() => ({ data: [] })),
    ]).then(([s, d]) => {
      setSummary(s.data);
      setDocs(d.data || []);
    }).finally(() => setLoading(false));
  }, [user?.id]);

  const status = summary?.verified ? 'verified' : summary?.pending ? 'pending' : 'not_started';

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-black text-on-surface mb-6">Vérification du compte</h1>

          {loading ? (
            <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
          ) : (
            <>
              {/* Status banner */}
              <div className={`flex items-center gap-4 p-5 rounded-2xl border mb-6 ${
                status === 'verified' ? 'bg-secondary/10 border-secondary/20' :
                status === 'pending'  ? 'bg-amber-50 border-amber-200' :
                'bg-surface-secondary border-outline'
              }`}>
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                  status === 'verified' ? 'bg-secondary/20' :
                  status === 'pending'  ? 'bg-amber-100' :
                  'bg-surface-container'
                }`}>
                  <span className={`material-symbols-outlined text-3xl fill-icon ${
                    status === 'verified' ? 'text-secondary' :
                    status === 'pending'  ? 'text-amber-600' :
                    'text-on-surface-variant'
                  }`}>{status === 'verified' ? 'verified_user' : status === 'pending' ? 'pending' : 'gpp_maybe'}</span>
                </div>
                <div>
                  <p className="font-bold text-on-surface">
                    {status === 'verified' ? 'Compte vérifié ✓' : status === 'pending' ? 'Vérification en cours' : 'Compte non vérifié'}
                  </p>
                  <p className="text-sm text-on-surface-variant mt-0.5">
                    {status === 'verified' ? 'Votre profil est certifié MENWORK' : status === 'pending' ? 'Vos documents sont en cours d\'analyse' : 'Soumettez vos documents pour obtenir la certification'}
                  </p>
                </div>
              </div>

              {/* Documents list */}
              {docs.length > 0 && (
                <div className="card mb-6">
                  <div className="px-5 py-4 border-b border-outline">
                    <h2 className="font-bold text-on-surface">Documents soumis</h2>
                  </div>
                  <div className="divide-y divide-outline">
                    {docs.map(d => (
                      <div key={d.id} className="px-5 py-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="material-symbols-outlined text-on-surface-variant">description</span>
                          <div>
                            <p className="text-sm font-semibold text-on-surface">{d.document_type || 'Document'}</p>
                            <p className="text-xs text-on-surface-variant">{d.created_at ? new Date(d.created_at).toLocaleDateString('fr-FR') : ''}</p>
                          </div>
                        </div>
                        <span className={`badge ${d.status === 'verified' ? 'badge-green' : d.status === 'pending' ? 'badge-amber' : 'badge-gray'}`}>
                          {d.status || '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {status !== 'verified' && (
                <div className="card p-6">
                  <h2 className="font-bold text-on-surface mb-2">Besoin de vérification ?</h2>
                  <p className="text-sm text-on-surface-variant mb-4">Pour obtenir la certification MENWORK, vous devez soumettre votre CNI et votre certificat professionnel lors de l'inscription.</p>
                  <a href="/register?type=provider" className="inline-flex items-center gap-2 px-5 py-2.5 bg-secondary text-white rounded-xl text-sm font-bold hover:bg-secondary-light transition-colors">
                    <span className="material-symbols-outlined text-base">verified_user</span>
                    Relancer la vérification
                  </a>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
