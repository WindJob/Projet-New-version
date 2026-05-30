import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '../components/Sidebar';
import { missionAPI } from '../services/api';

const STATUS_CONFIG = {
  pending: { label: 'En attente', color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200', icon: 'hourglass_empty' },
  accepted: { label: 'Acceptée', color: 'text-secondary', bg: 'bg-emerald-50 border-emerald-200', icon: 'check_circle' },
  refused: { label: 'Refusée', color: 'text-red-600', bg: 'bg-red-50 border-red-200', icon: 'cancel' },
  withdrawn: { label: 'Retirée', color: 'text-slate-500', bg: 'bg-slate-50 border-slate-200', icon: 'remove_circle' },
};

export default function ProviderProposals() {
  const { user } = useSelector((s) => s.auth);
  const [proposals, setProposals] = useState([]);
  const [stats, setStats] = useState({ total: 0, accepted: 0, pending: 0, refused: 0, total_revenue: 0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!user) return;
    Promise.all([
      missionAPI.getProposals({ provider_id: user.id }),
      missionAPI.getProviderProposalStats(user.id),
    ])
      .then(([pRes, sRes]) => {
        setProposals(pRes.data || []);
        setStats(sRes.data || {});
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const filtered = filter === 'all' ? proposals : proposals.filter((p) => p.status === filter);

  const withdrawProposal = async (id) => {
    if (!window.confirm('Retirer cette proposition ?')) return;
    try {
      await missionAPI.updateProposal(id, { status: 'withdrawn' });
      setProposals((prev) => prev.map((p) => p.id === id ? { ...p, status: 'withdrawn' } : p));
    } catch {}
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 p-8">
        <div className="mb-8">
          <h1 className="font-display text-3xl font-black text-on-surface leading-none">Mes Propositions</h1>
          <p className="text-on-surface-variant mt-2 text-sm">Suivez l'état de vos candidatures aux missions.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Envoyées', value: stats.total, icon: 'send' },
            { label: 'Acceptées', value: stats.accepted, icon: 'check_circle', color: 'text-secondary' },
            { label: 'En attente', value: stats.pending, icon: 'hourglass_empty', color: 'text-amber-600' },
            { label: 'Refusées', value: stats.refused, icon: 'cancel', color: 'text-red-600' },
          ].map((s) => (
            <div key={s.label} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">{s.label}</p>
              <div className="flex items-end justify-between">
                <span className="text-3xl font-black text-on-surface">{s.value}</span>
                <span className={`material-symbols-outlined text-slate-400 ${s.color || ''}`}>{s.icon}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Revenue */}
        {stats.total_revenue > 0 && (
          <div className="bg-secondary/10 border border-secondary/20 rounded-xl p-5 mb-6 flex items-center gap-3">
            <span className="material-symbols-outlined text-secondary">payments</span>
            <div>
              <p className="text-xs text-secondary font-bold uppercase tracking-wider">Revenus sur propositions acceptées</p>
              <p className="text-2xl font-black text-secondary">{stats.total_revenue.toLocaleString('fr-FR')} FCFA</p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {[
            { key: 'all', label: 'Toutes' },
            { key: 'pending', label: 'En attente' },
            { key: 'accepted', label: 'Acceptées' },
            { key: 'refused', label: 'Refusées' },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                filter === f.key ? 'bg-primary-container text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Proposal cards */}
        {loading ? (
          <div className="text-center py-20 text-slate-400">
            <span className="material-symbols-outlined text-5xl animate-spin">sync</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-white border border-dashed border-slate-200 rounded-xl">
            <span className="material-symbols-outlined text-5xl text-slate-300">description</span>
            <p className="mt-2 text-slate-500 font-medium">Aucune proposition</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((p) => {
              const st = STATUS_CONFIG[p.status] || STATUS_CONFIG.pending;
              return (
                <div key={p.id} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex flex-col lg:flex-row lg:items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full border ${st.bg} ${st.color}`}>
                          <span className="material-symbols-outlined text-xs">{st.icon}</span>
                          {st.label}
                        </span>
                        <span className="text-xs text-slate-400">
                          {p.created_at ? new Date(p.created_at).toLocaleDateString('fr-FR') : ''}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 font-mono">Mission #{p.mission_id?.slice(-8)}</p>
                      {p.message && (
                        <p className="text-sm text-slate-600 mt-2 line-clamp-2">{p.message}</p>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3 lg:w-60">
                      <div className="bg-surface p-3 rounded-lg">
                        <p className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">Montant</p>
                        <p className="text-base font-bold text-on-surface">
                          {p.amount > 0 ? `${p.amount.toLocaleString('fr-FR')} FCFA` : '—'}
                        </p>
                      </div>
                      <div className="bg-surface p-3 rounded-lg">
                        <p className="text-[10px] text-slate-400 uppercase font-bold mb-0.5">Durée</p>
                        <p className="text-base font-bold text-on-surface">{p.duration || '—'}</p>
                      </div>
                    </div>
                    {p.status === 'pending' && (
                      <button
                        onClick={() => withdrawProposal(p.id)}
                        className="text-xs text-red-500 font-semibold hover:text-red-700 whitespace-nowrap self-start mt-1"
                      >
                        Retirer
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
