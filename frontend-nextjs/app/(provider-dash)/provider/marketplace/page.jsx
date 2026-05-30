'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useSelector } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { missionAPI, categoryAPI } from '@/services/api';

export default function ProviderMarketplace() {
  const { user }     = useSelector(s => s.auth);
  const [missions,   setMissions]   = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [filters,    setFilters]    = useState({ category: '', city: '', q: '' });
  const [applying,   setApplying]   = useState(null);
  const [msg,        setMsg]        = useState('');

  useEffect(() => {
    categoryAPI.getCategories().then(r => setCategories(r.data || [])).catch(() => {});
  }, []);

  const fetchMissions = useCallback(() => {
    setLoading(true);
    const params = { status: 'open', limit: 20 };
    if (filters.category) params.category = filters.category;
    if (filters.city)     params.city     = filters.city;
    if (filters.q)        params.q        = filters.q;
    missionAPI.getMissions(params)
      .then(r => setMissions(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => { fetchMissions(); }, [fetchMissions]);

  const apply = async (missionId) => {
    setApplying(missionId);
    try {
      await missionAPI.createProposal({ mission_id: missionId, provider_id: user?.id, message: 'Je suis intéressé par cette mission.' });
      setMsg('Proposition envoyée avec succès !');
      setTimeout(() => setMsg(''), 3000);
    } catch { setMsg('Erreur lors de l\'envoi de la proposition'); setTimeout(() => setMsg(''), 3000); }
    finally  { setApplying(null); }
  };

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-2xl font-black text-on-surface">Marketplace des missions</h1>
            <p className="text-on-surface-variant text-sm mt-1">{missions.length} mission{missions.length !== 1 ? 's' : ''} disponible{missions.length !== 1 ? 's' : ''}</p>
          </div>
        </div>
        {msg && <div className={`flex items-center gap-3 p-3 rounded-xl text-sm mb-5 ${msg.includes('succès') ? 'bg-secondary/10 text-secondary border border-secondary/20' : 'bg-error-container text-error border border-error/20'}`}><span className="material-symbols-outlined text-base fill-icon">{msg.includes('succès') ? 'check_circle' : 'error'}</span>{msg}</div>}

        {/* Filters */}
        <div className="card p-4 mb-6 grid grid-cols-3 gap-3">
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base">search</span>
            <input value={filters.q} onChange={e => setFilters(p => ({ ...p, q: e.target.value }))} placeholder="Rechercher…" className="input-field pl-10 py-2.5 text-sm" />
          </div>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base">category</span>
            <select value={filters.category} onChange={e => setFilters(p => ({ ...p, category: e.target.value }))} className="input-field pl-10 py-2.5 text-sm appearance-none">
              <option value="">Toutes catégories</option>
              {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div className="relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-base">location_on</span>
            <input value={filters.city} onChange={e => setFilters(p => ({ ...p, city: e.target.value }))} placeholder="Ville…" className="input-field pl-10 py-2.5 text-sm" />
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
        ) : missions.length === 0 ? (
          <div className="card p-16 text-center">
            <span className="material-symbols-outlined text-5xl text-on-surface-variant/20 block mb-4">work_off</span>
            <p className="text-on-surface-variant">Aucune mission disponible pour le moment</p>
          </div>
        ) : (
          <div className="space-y-4">
            {missions.map(m => (
              <div key={m.id} className="card p-5 hover:shadow-card-md transition-shadow">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-bold text-on-surface">{m.title}</h3>
                      {m.urgent && <span className="badge bg-red-100 text-red-700">URGENT</span>}
                    </div>
                    {m.description && <p className="text-sm text-on-surface-variant line-clamp-2 mb-3">{m.description}</p>}
                    <div className="flex items-center gap-4 text-xs text-on-surface-variant">
                      {m.category && <span className="badge-blue">{m.category}</span>}
                      {m.budget && <span className="flex items-center gap-1 font-bold text-secondary"><span className="material-symbols-outlined text-xs">payments</span>{typeof m.budget === 'number' ? m.budget.toLocaleString('fr-FR') + ' FCFA' : m.budget}</span>}
                      {m.city && <span className="flex items-center gap-1"><span className="material-symbols-outlined text-xs">location_on</span>{m.city}</span>}
                      {m.deadline && <span className="flex items-center gap-1"><span className="material-symbols-outlined text-xs">calendar_today</span>{m.deadline}</span>}
                    </div>
                  </div>
                  <button onClick={() => apply(m.id)} disabled={applying === m.id}
                    className="shrink-0 flex items-center gap-2 px-4 py-2.5 bg-secondary text-white rounded-xl text-sm font-bold hover:bg-secondary-light transition-colors disabled:opacity-60">
                    {applying === m.id ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <span className="material-symbols-outlined text-base">send</span>}
                    Postuler
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
