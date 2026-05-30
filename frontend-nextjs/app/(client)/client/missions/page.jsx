'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSelector } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { missionAPI } from '@/services/api';

const STATUS = {
  open:        { label: 'Ouverte',     cls: 'bg-blue-100 text-blue-700'   },
  in_progress: { label: 'En cours',    cls: 'bg-amber-100 text-amber-700' },
  review:      { label: 'En révision', cls: 'bg-purple-100 text-purple-700'},
  completed:   { label: 'Terminée',    cls: 'bg-green-100 text-green-700' },
  cancelled:   { label: 'Annulée',     cls: 'bg-red-100 text-red-700'     },
};

export default function ClientMissions() {
  const { user } = useSelector(s => s.auth);
  const [missions, setMissions] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [filter,   setFilter]   = useState('all');

  useEffect(() => {
    if (!user?.id) return;
    missionAPI.getMissions({ client_id: user.id })
      .then(r => setMissions(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  const filtered = filter === 'all' ? missions : missions.filter(m => m.status === filter);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar variant="light" />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-2xl font-black text-on-surface">Mes missions</h1>
            <p className="text-on-surface-variant text-sm mt-1">{missions.length} mission{missions.length > 1 ? 's' : ''} au total</p>
          </div>
          <Link href="/client/publish"
            className="flex items-center gap-2 px-5 py-2.5 bg-secondary text-white rounded-xl text-sm font-bold hover:bg-secondary-light transition-colors">
            <span className="material-symbols-outlined text-base">add</span>
            Nouvelle mission
          </Link>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 mb-6 flex-wrap">
          {[{ key: 'all', label: 'Toutes' }, { key: 'open', label: 'Ouvertes' }, { key: 'in_progress', label: 'En cours' }, { key: 'completed', label: 'Terminées' }].map(f => (
            <button key={f.key} onClick={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${filter === f.key ? 'bg-primary text-white shadow-sm' : 'bg-white border border-outline text-on-surface-variant hover:text-on-surface'}`}>
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <div className="card p-16 text-center">
            <span className="material-symbols-outlined text-5xl text-on-surface-variant/20 block mb-4">work_off</span>
            <p className="text-on-surface-variant font-semibold mb-4">Aucune mission trouvée</p>
            <Link href="/client/publish" className="btn-primary">Publier votre première mission</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map(m => {
              const s = STATUS[m.status] || STATUS.open;
              return (
                <div key={m.id} className="card p-5 hover:shadow-card-md transition-shadow">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-bold text-on-surface">{m.title}</h3>
                        <span className={`badge ${s.cls}`}>{s.label}</span>
                      </div>
                      {m.description && <p className="text-sm text-on-surface-variant line-clamp-2 mb-3">{m.description}</p>}
                      <div className="flex items-center gap-4 text-xs text-on-surface-variant">
                        {m.budget && <span className="flex items-center gap-1"><span className="material-symbols-outlined text-xs">payments</span>{m.budget} FCFA</span>}
                        {m.deadline && <span className="flex items-center gap-1"><span className="material-symbols-outlined text-xs">calendar_today</span>{m.deadline}</span>}
                        {m.created_at && <span className="flex items-center gap-1"><span className="material-symbols-outlined text-xs">schedule</span>{new Date(m.created_at).toLocaleDateString('fr-FR')}</span>}
                      </div>
                    </div>
                    <Link href={`/client/missions/${m.id}`}
                      className="shrink-0 px-4 py-2 border border-outline rounded-xl text-sm font-semibold text-on-surface hover:bg-surface-secondary transition-colors">
                      Voir
                    </Link>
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
