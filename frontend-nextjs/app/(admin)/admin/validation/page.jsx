'use client';
import { useState, useEffect } from 'react';
import Sidebar from '@/components/Sidebar';
import { verificationAPI } from '@/services/api';

export default function AdminValidation() {
  const [docs,    setDocs]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter,  setFilter]  = useState('pending');

  const loadDocs = (f) => {
    setLoading(true);
    verificationAPI.getDocuments(undefined, f === 'all' ? undefined : f)
      .then(r => setDocs(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadDocs(filter); }, [filter]);

  const verify = async (id) => {
    await verificationAPI.verifyDocument(id).catch(() => {});
    setDocs(p => p.map(d => d.id === id ? { ...d, status: 'verified' } : d));
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-black text-on-surface">Validation des prestataires</h1>
          <p className="text-on-surface-variant text-sm mt-1">Examinez et validez les documents soumis pour certification</p>
        </div>

        <div className="flex gap-2 mb-6">
          {['pending', 'verified', 'rejected', 'all'].map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold capitalize transition-all ${filter === s ? 'bg-primary text-white' : 'bg-white border border-outline text-on-surface-variant hover:text-on-surface'}`}>
              {s === 'all' ? 'Tous' : s === 'pending' ? 'En attente' : s === 'verified' ? 'Validés' : 'Rejetés'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
        ) : docs.length === 0 ? (
          <div className="card p-16 text-center">
            <span className="material-symbols-outlined text-5xl text-on-surface-variant/20 block mb-4">verified_user</span>
            <p className="text-on-surface-variant">Aucun document trouvé</p>
          </div>
        ) : (
          <div className="space-y-4">
            {docs.map(d => (
              <div key={d.id} className="card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-primary fill-icon">description</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-bold text-on-surface">Document #{d.id}</p>
                        <span className={`badge ${d.status === 'verified' ? 'badge-green' : d.status === 'pending' ? 'badge-amber' : 'badge-red'}`}>{d.status}</span>
                      </div>
                      <p className="text-sm text-on-surface-variant">{d.document_type || 'Non spécifié'} · Utilisateur #{d.user_id}</p>
                      <p className="text-xs text-on-surface-variant mt-1">{d.created_at ? new Date(d.created_at).toLocaleDateString('fr-FR') : ''}</p>
                    </div>
                  </div>
                  {d.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => verify(d.id)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-secondary text-white rounded-xl text-sm font-bold hover:bg-secondary-light transition-colors">
                        <span className="material-symbols-outlined text-sm">check</span>Valider
                      </button>
                      <button className="flex items-center gap-1.5 px-4 py-2 bg-error text-white rounded-xl text-sm font-bold hover:opacity-90 transition-opacity">
                        <span className="material-symbols-outlined text-sm">close</span>Rejeter
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
