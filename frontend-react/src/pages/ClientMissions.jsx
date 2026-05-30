import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Sidebar from '../components/Sidebar';
import { missionAPI } from '../services/api';

const STATUS_LABELS = {
  open: { label: 'En attente', color: 'text-amber-600', bg: 'bg-amber-50', icon: 'hourglass_empty' },
  in_progress: { label: 'En cours', color: 'text-primary-container', bg: 'bg-blue-50', icon: 'sync' },
  completed: { label: 'Terminé', color: 'text-secondary', bg: 'bg-emerald-50', icon: 'check_circle' },
  cancelled: { label: 'Annulé', color: 'text-red-600', bg: 'bg-red-50', icon: 'cancel' },
  pending: { label: 'En attente', color: 'text-amber-600', bg: 'bg-amber-50', icon: 'pending_actions' },
};

export default function ClientMissions() {
  const { user } = useSelector((s) => s.auth);
  const navigate = useNavigate();
  const [missions, setMissions] = useState([]);
  const [stats, setStats] = useState({ total: 0, in_progress: 0, completed: 0, pending: 0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!user) return;
    Promise.all([
      missionAPI.getMissions({ client_id: user.id }),
      missionAPI.getClientStats(user.id),
    ])
      .then(([mRes, sRes]) => {
        setMissions(mRes.data || []);
        setStats(sRes.data || { total: 0, in_progress: 0, completed: 0, pending: 0 });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const filtered = filter === 'all' ? missions : missions.filter((m) => m.status === filter);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 p-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <nav className="flex items-center gap-2 text-xs text-slate-400 mb-2 uppercase tracking-widest font-bold">
              <span>Plateforme</span>
              <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              <span className="text-primary-container">Missions</span>
            </nav>
            <h1 className="font-display text-3xl font-black text-on-surface leading-none">Gestion des Missions</h1>
            <p className="text-on-surface-variant mt-2 max-w-2xl text-sm">
              Supervisez vos projets, suivez l'avancement des prestataires et gérez vos publications.
            </p>
          </div>
          <Link
            to="/client/publish"
            className="flex items-center gap-2 px-5 py-2.5 bg-primary-container text-white font-semibold rounded-lg hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-lg">add_circle</span>
            Nouvelle Mission
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Missions', value: stats.total, icon: 'assignment', color: '' },
            { label: 'En cours', value: stats.in_progress, icon: 'sync', color: 'border-l-4 border-l-primary-container' },
            { label: 'Terminées', value: stats.completed, icon: 'check_circle', color: 'border-l-4 border-l-secondary' },
            { label: 'En attente', value: stats.pending, icon: 'hourglass_empty', color: 'border-l-4 border-l-amber-500' },
          ].map((s) => (
            <div key={s.label} className={`bg-white border border-slate-200 rounded-xl p-5 shadow-sm ${s.color}`}>
              <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">{s.label}</p>
              <div className="flex items-end justify-between">
                <span className="text-3xl font-black text-on-surface">{s.value}</span>
                <span className="material-symbols-outlined text-slate-400">{s.icon}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {[
            { key: 'all', label: 'Toutes' },
            { key: 'open', label: 'En attente' },
            { key: 'in_progress', label: 'En cours' },
            { key: 'completed', label: 'Terminées' },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                filter === f.key
                  ? 'bg-primary-container text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Mission list */}
        {loading ? (
          <div className="text-center py-20 text-slate-400">
            <span className="material-symbols-outlined text-5xl">sync</span>
            <p className="mt-2">Chargement...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-white border border-dashed border-slate-200 rounded-xl">
            <span className="material-symbols-outlined text-5xl text-slate-300">assignment</span>
            <p className="mt-2 text-slate-500 font-medium">Aucune mission trouvée</p>
            <Link to="/client/publish" className="mt-4 inline-flex items-center gap-2 px-5 py-2 bg-primary-container text-white rounded-lg text-sm font-semibold">
              <span className="material-symbols-outlined text-sm">add</span> Publier une mission
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((m) => {
              const st = STATUS_LABELS[m.status] || STATUS_LABELS.open;
              return (
                <div key={m.id} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow group">
                  <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        {m.category && (
                          <span className="bg-primary-container text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                            {m.category}
                          </span>
                        )}
                        <span className="text-xs text-slate-400">
                          Publié le {m.created_at ? new Date(m.created_at).toLocaleDateString('fr-FR') : '—'}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-on-surface group-hover:text-primary-container transition-colors">
                        {m.title}
                      </h3>
                      {m.description && (
                        <p className="text-sm text-slate-500 mt-1 line-clamp-1">{m.description}</p>
                      )}
                      <div className="flex items-center gap-4 mt-3">
                        <div className={`flex items-center gap-1.5 text-sm font-semibold ${st.color}`}>
                          <span className="material-symbols-outlined text-sm">{st.icon}</span>
                          {st.label}
                        </div>
                        {m.budget > 0 && (
                          <>
                            <span className="h-4 w-px bg-slate-200" />
                            <span className="text-sm text-slate-600">
                              {m.budget.toLocaleString('fr-FR')} FCFA
                            </span>
                          </>
                        )}
                        {m.deadline && (
                          <>
                            <span className="h-4 w-px bg-slate-200" />
                            <span className="text-sm text-slate-500">
                              Deadline: {new Date(m.deadline).toLocaleDateString('fr-FR')}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {m.status === 'in_progress' && (
                      <div className="lg:w-44">
                        <div className="flex justify-between text-[11px] font-bold uppercase text-slate-400 mb-1">
                          <span>Progression</span>
                          <span>{m.progress || 0}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary-container rounded-full"
                            style={{ width: `${m.progress || 0}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => navigate(`/client/missions/${m.id}`)}
                        className="px-5 py-2 bg-primary-container text-white rounded-lg text-sm font-semibold hover:opacity-90 whitespace-nowrap"
                      >
                        Voir détails
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Security note */}
        <div className="mt-10 bg-blue-50 border border-blue-100 rounded-xl p-5 flex items-start gap-4">
          <span className="material-symbols-outlined text-blue-600 mt-0.5">verified_user</span>
          <div>
            <h4 className="font-bold text-slate-900 text-sm">Transactions sécurisées</h4>
            <p className="text-xs text-slate-600 mt-1">
              Les fonds sont conservés en séquestre jusqu'à la validation finale de chaque mission.
            </p>
          </div>
        </div>

        {/* FAB */}
        <Link
          to="/client/publish"
          className="fixed bottom-8 right-8 h-14 w-14 bg-primary-container text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-50"
          title="Publier une mission"
        >
          <span className="material-symbols-outlined">add</span>
        </Link>
      </main>
    </div>
  );
}
