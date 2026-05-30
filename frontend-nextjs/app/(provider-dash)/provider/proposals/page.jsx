'use client';
import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { missionAPI } from '@/services/api';

const STATUS_CLS = { pending: 'badge-amber', accepted: 'badge-green', rejected: 'badge-red' };

export default function ProviderProposals() {
  const { user }    = useSelector(s => s.auth);
  const [proposals, setProposals] = useState([]);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    missionAPI.getProposals({ provider_id: user.id })
      .then(r => setProposals(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-black text-on-surface">Mes propositions</h1>
          <p className="text-on-surface-variant text-sm mt-1">{proposals.length} proposition{proposals.length !== 1 ? 's' : ''} envoyée{proposals.length !== 1 ? 's' : ''}</p>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Envoyées',   value: proposals.length,                                      color: 'text-primary'   },
            { label: 'Acceptées',  value: proposals.filter(p => p.status === 'accepted').length, color: 'text-secondary' },
            { label: 'En attente', value: proposals.filter(p => p.status === 'pending').length,  color: 'text-amber-600' },
          ].map(s => (
            <div key={s.label} className="card p-5">
              <p className={`text-3xl font-black ${s.color}`}>{s.value}</p>
              <p className="text-xs text-on-surface-variant mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
        ) : proposals.length === 0 ? (
          <div className="card p-16 text-center">
            <span className="material-symbols-outlined text-5xl text-on-surface-variant/20 block mb-4">description</span>
            <p className="text-on-surface-variant mb-4">Aucune proposition envoyée</p>
            <a href="/provider/marketplace" className="btn-secondary">Explorer le marketplace</a>
          </div>
        ) : (
          <div className="space-y-4">
            {proposals.map(p => (
              <div key={p.id} className="card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-bold text-on-surface">{p.mission_title || `Mission #${p.mission_id}`}</h3>
                      <span className={STATUS_CLS[p.status] || 'badge-gray'}>{p.status || '—'}</span>
                    </div>
                    {p.message && <p className="text-sm text-on-surface-variant line-clamp-2 mb-2">{p.message}</p>}
                    <div className="flex items-center gap-4 text-xs text-on-surface-variant">
                      {p.price && <span className="font-bold text-secondary">{p.price} FCFA</span>}
                      {p.created_at && <span>{new Date(p.created_at).toLocaleDateString('fr-FR')}</span>}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
