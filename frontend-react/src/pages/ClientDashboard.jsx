import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Sidebar from '../components/Sidebar';
import { reviewAPI, notificationAPI, missionAPI } from '../services/api';

// ── Constants ─────────────────────────────────────────────────────────────────

const STATUS = {
  in_progress: { label: 'En cours',    bg: 'bg-primary-container/10', text: 'text-primary', dot: 'bg-primary-container', bar: 'bg-secondary'   },
  review:      { label: 'En révision', bg: 'bg-amber-50',             text: 'text-amber-700',          dot: 'bg-amber-400',         bar: 'bg-amber-400'   },
  completed:   { label: 'Terminée',    bg: 'bg-secondary/10',         text: 'text-secondary',          dot: 'bg-secondary',         bar: 'bg-secondary'   },
  cancelled:   { label: 'Annulée',     bg: 'bg-error/10',             text: 'text-error',              dot: 'bg-error',             bar: 'bg-error'       },
  pending:     { label: 'En attente',  bg: 'bg-surface-secondary',    text: 'text-on-surface-variant', dot: 'bg-outline-variant/50',bar: 'bg-outline-variant/30' },
};

const FILTERS = [
  { key: 'all',         label: 'Toutes'      },
  { key: 'in_progress', label: 'En cours'    },
  { key: 'review',      label: 'En révision' },
  { key: 'completed',   label: 'Terminées'   },
];

// ── Component ─────────────────────────────────────────────────────────────────

export default function ClientDashboard() {
  const { user } = useSelector((s) => s.auth);
  const [activeFilter, setActiveFilter] = useState('all');
  const [missions,      setMissions]     = useState([]);
  const [recentReviews, setRecentReviews]= useState([]);
  const [stats, setStats] = useState({ total: '—', active: '—', reviews: '—', unread: '—' });

  const displayName = user?.full_name?.split(' ')[0] || 'Client';

  useEffect(() => {
    if (!user?.id) return;
    Promise.all([
      missionAPI.getMissions({ client_id: user.id }).catch(() => ({ data: [] })),
      reviewAPI.getReviews({ client_id: user.id, limit: 5 }).catch(() => ({ data: [] })),
      notificationAPI.getUnreadCount(user.id).catch(() => ({ data: { unread_count: 0 } })),
    ]).then(([missionsRes, reviewsRes, notifRes]) => {
      const missionList = missionsRes.data || [];
      const reviews     = reviewsRes.data  || [];
      const unread      = notifRes.data?.unread_count ?? 0;
      const active      = missionList.filter((m) => m.status === 'in_progress').length;

      setStats({
        total:   String(missionList.length),
        active:  String(active),
        reviews: String(reviews.length),
        unread:  String(unread),
      });
      setMissions(missionList);
      setRecentReviews(reviews.slice(0, 3));
    });
  }, [user?.id]);

  const filtered = useMemo(
    () => activeFilter === 'all' ? missions : missions.filter((m) => m.status === activeFilter),
    [missions, activeFilter],
  );

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />

      <main className="ml-64 flex-1 min-w-0">

        {/* ── Hero ──────────────────────────────────────────── */}
        <div className="relative overflow-hidden px-8 py-12 min-h-[200px]"
          style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1920&q=80)', backgroundSize: 'cover', backgroundPosition: 'center 25%' }}>
          <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(30,58,138,0.22) 0%, rgba(30,58,138,0.50) 100%)' }} />
          <div className="absolute -top-12 -right-12 w-52 h-52 rounded-full bg-white/5 pointer-events-none" />
          <div className="absolute -bottom-8 left-1/3 w-36 h-36 rounded-full bg-white/5 pointer-events-none" />
          <div className="relative flex items-center justify-between gap-6" style={{ textShadow: '0 1px 8px rgba(0,0,0,0.8)' }}>
            <div className="flex items-center gap-5">
              <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0 text-white font-black text-xl font-display">
                {user?.full_name?.[0]?.toUpperCase() || 'C'}
              </div>
              <div>
                <p className="text-white/50 text-[11px] font-bold uppercase tracking-widest mb-0.5">Espace client</p>
                <h1 className="text-white font-black text-xl font-display leading-none">
                  Bonjour, {displayName} !
                </h1>
                <p className="text-white/50 text-sm mt-1.5">Gérez vos missions et suivez vos prestataires en temps réel</p>
              </div>
            </div>
            <Link to="/client/publish"
              className="flex items-center gap-2 px-5 py-3 bg-secondary text-white text-sm font-bold rounded-xl hover:opacity-90 transition-opacity shadow-sm shrink-0">
              <span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>rocket_launch</span>
              Publier une mission
            </Link>
          </div>

          {/* Stats row */}
          <div className="relative mt-6 grid grid-cols-4 gap-3">
            {[
              { icon: 'rocket_launch',        label: 'Missions publiées', value: stats.total,   color: 'text-white/70'        },
              { icon: 'pending_actions',       label: 'En cours',          value: stats.active,  color: 'text-amber-300'       },
              { icon: 'star',                  label: 'Avis donnés',       value: stats.reviews, color: 'text-secondary-light' },
              { icon: 'notifications_active',  label: 'Non lues',          value: stats.unread,  color: 'text-white/60'        },
            ].map(({ icon, label, value, color }) => (
              <div key={label} className="bg-white/8 border border-white/10 rounded-xl px-4 py-3 flex items-center gap-3">
                <span className={`material-symbols-outlined text-lg ${color} shrink-0`} style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
                <div>
                  <p className="text-white font-black text-xl leading-none">{value}</p>
                  <p className="text-white/40 text-[10px] font-semibold mt-0.5">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Content ───────────────────────────────────────── */}
        <div className="px-8 py-6 space-y-6">

          <div className="grid grid-cols-3 gap-6">

            {/* ── Missions list ── */}
            <div className="col-span-2">
              <div className="bg-white rounded-2xl border border-outline/70 shadow-sm overflow-hidden">

                {/* Card header */}
                <div className="px-6 py-4 border-b border-outline/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-primary-container/10 flex items-center justify-center">
                      <span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>work</span>
                    </div>
                    <div>
                      <h2 className="font-display font-bold text-on-surface text-sm">Mes missions</h2>
                      <p className="text-xs text-on-surface-variant">{missions.length} mission{missions.length > 1 ? 's' : ''} au total</p>
                    </div>
                  </div>
                  <div className="flex gap-1 p-1 bg-background rounded-xl border border-outline/50">
                    {FILTERS.map((f) => (
                      <button key={f.key} onClick={() => setActiveFilter(f.key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          activeFilter === f.key ? 'bg-primary-container text-white shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
                        }`}>
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mission rows */}
                <div className="divide-y divide-outline">
                  {filtered.length === 0 ? (
                    <div className="p-14 text-center">
                      <div className="w-14 h-14 rounded-2xl bg-background flex items-center justify-center mx-auto mb-4">
                        <span className="material-symbols-outlined text-3xl text-on-surface-variant/20">work_off</span>
                      </div>
                      <p className="text-sm font-semibold text-on-surface-variant/60 mb-1">Aucune mission dans cette catégorie</p>
                      <p className="text-xs text-on-surface-variant/40">Publiez votre première mission pour démarrer</p>
                      <Link to="/client/publish"
                        className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 bg-primary-container text-white text-xs font-bold rounded-xl hover:opacity-90 transition-opacity">
                        <span className="material-symbols-outlined text-sm">add</span>
                        Publier une mission
                      </Link>
                    </div>
                  ) : (
                    filtered.map((m) => {
                      const s = STATUS[m.status] || STATUS.pending;
                      return (
                        <div key={m.id} className="px-6 py-4 hover:bg-background/40 transition-colors group">
                          <div className="flex items-start gap-4">
                            <div className="flex-1 min-w-0">

                              {/* Title + badge */}
                              <div className="flex items-center gap-2.5 mb-2">
                                <h3 className="font-bold text-sm text-on-surface truncate leading-snug">{m.title}</h3>
                                <span className={`shrink-0 flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${s.bg} ${s.text}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
                                  {s.label}
                                </span>
                              </div>

                              {/* Meta */}
                              <div className="flex flex-wrap items-center gap-3 text-xs text-on-surface-variant/70 mb-3">
                                <span className="flex items-center gap-1">
                                  <span className="material-symbols-outlined text-xs">person</span>
                                  {m.provider}
                                </span>
                                <span className="flex items-center gap-1">
                                  <span className="material-symbols-outlined text-xs">payments</span>
                                  {m.budget}
                                </span>
                                <span className="flex items-center gap-1">
                                  <span className="material-symbols-outlined text-xs">calendar_today</span>
                                  Échéance {m.deadline}
                                </span>
                              </div>

                              {/* Progress bar */}
                              {m.status !== 'completed' && m.status !== 'cancelled' ? (
                                <div className="flex items-center gap-3">
                                  <div className="flex-1 bg-outline-variant/15 rounded-full h-1.5 overflow-hidden">
                                    <div className={`h-full rounded-full transition-all ${s.bar}`} style={{ width: `${m.progress}%` }} />
                                  </div>
                                  <span className="text-[10px] font-bold text-on-surface-variant/50 shrink-0 w-8 text-right">{m.progress}%</span>
                                </div>
                              ) : m.status === 'completed' ? (
                                <span className="inline-flex items-center gap-1 text-xs text-secondary font-semibold">
                                  <span className="material-symbols-outlined text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                                  Mission complétée avec succès
                                </span>
                              ) : null}

                            </div>

                            {/* Chat action */}
                            <Link to="/messages"
                              className="opacity-0 group-hover:opacity-100 w-9 h-9 rounded-xl hover:bg-primary-container/10 flex items-center justify-center transition-all text-on-surface-variant hover:text-primary shrink-0">
                              <span className="material-symbols-outlined text-base">chat_bubble</span>
                            </Link>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Card footer */}
                {filtered.length > 0 && (
                  <div className="px-6 py-3 border-t border-outline/50 bg-background/30 flex items-center justify-between">
                    <p className="text-xs text-on-surface-variant/50">{filtered.length} résultat{filtered.length > 1 ? 's' : ''}</p>
                    <Link to="/client/publish"
                      className="flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">
                      <span className="material-symbols-outlined text-sm">add</span>
                      Nouvelle mission
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* ── Right column ── */}
            <div className="col-span-1 space-y-5">

              {/* Quick actions */}
              <div className="bg-white rounded-2xl border border-outline/70 shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-outline/50 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-base" style={{ fontVariationSettings: "'FILL' 1" }}>apps</span>
                  <h3 className="font-display font-bold text-on-surface text-sm">Actions rapides</h3>
                </div>
                <div className="p-4 space-y-2">
                  {[
                    { to: '/client/publish', icon: 'rocket_launch',  label: 'Publier une mission', sub: 'Trouvez l\'expert idéal',      color: 'bg-primary-container/10', ic: 'text-primary' },
                    { to: '/search',         icon: 'manage_search',  label: 'Trouver un expert',   sub: 'Parcourez les profils',         color: 'bg-secondary/10',         ic: 'text-secondary'          },
                    { to: '/messages',       icon: 'chat_bubble',    label: 'Messagerie',           sub: 'Vos conversations actives',     color: 'bg-blue-50',              ic: 'text-blue-600'           },
                    { to: '/chatbot',        icon: 'smart_toy',      label: 'Assistant IA',         sub: 'Besoin d\'aide ou conseils ?',  color: 'bg-amber-50',             ic: 'text-amber-600'          },
                  ].map(({ to, icon, label, sub, color, ic }) => (
                    <Link key={to} to={to}
                      className="flex items-center gap-3 p-3 rounded-xl hover:bg-background border border-transparent hover:border-outline/70 transition-all group">
                      <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center shrink-0`}>
                        <span className={`material-symbols-outlined text-lg ${ic}`} style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-on-surface">{label}</p>
                        <p className="text-[10px] text-on-surface-variant/60 mt-0.5">{sub}</p>
                      </div>
                      <span className="material-symbols-outlined text-sm text-on-surface-variant/20 group-hover:text-on-surface-variant/50 transition-colors">chevron_right</span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Tips card */}
              <div className="bg-primary-container rounded-2xl p-5 relative overflow-hidden">
                <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/5 pointer-events-none" />
                <div className="relative">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="material-symbols-outlined text-secondary-light text-base" style={{ fontVariationSettings: "'FILL' 1" }}>lightbulb</span>
                    <p className="text-white font-bold text-xs uppercase tracking-wider">Conseils MENWork</p>
                  </div>
                  <ul className="space-y-2.5">
                    {[
                      'Décrivez précisément votre besoin pour recevoir de meilleures offres.',
                      'Vérifiez les certifications avant de choisir un prestataire.',
                      'Suivez l\'avancement via la messagerie en temps réel.',
                      'Évaluez chaque prestataire pour aider la communauté.',
                    ].map((tip, i) => (
                      <li key={i} className="flex items-start gap-2 text-white/60 text-[11px] leading-relaxed">
                        <span className="w-1 h-1 rounded-full bg-secondary/15 mt-1.5 shrink-0" />
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Recent reviews */}
              {recentReviews.length > 0 && (
                <div className="bg-white rounded-2xl border border-outline/70 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 border-b border-outline/50 flex items-center gap-2">
                    <span className="material-symbols-outlined text-amber-500 text-base" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                    <h3 className="font-display font-bold text-on-surface text-sm">Derniers avis donnés</h3>
                  </div>
                  <div className="divide-y divide-outline">
                    {recentReviews.map((r) => (
                      <div key={r.id} className="px-5 py-3.5">
                        <div className="flex items-center gap-0.5 mb-1.5">
                          {[1,2,3,4,5].map((s) => (
                            <span key={s} className={`material-symbols-outlined text-sm ${s <= r.rating ? 'text-amber-400' : 'text-outline-variant/30'}`}
                              style={{ fontVariationSettings: s <= r.rating ? "'FILL' 1" : "'FILL' 0" }}>star</span>
                          ))}
                          <span className="text-[10px] text-on-surface-variant/40 ml-1.5">
                            {new Date(r.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                          </span>
                        </div>
                        <p className="text-xs text-on-surface-variant/70 line-clamp-2 leading-relaxed">{r.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>

          {/* ── CTA Banner ────────────────────────────────────── */}
          <div className="bg-primary-container rounded-2xl p-7 flex items-center justify-between relative overflow-hidden">
            <div className="absolute -top-8 -right-8 w-36 h-36 rounded-full bg-white/5 pointer-events-none" />
            <div className="absolute -bottom-6 left-1/4 w-24 h-24 rounded-full bg-white/5 pointer-events-none" />
            <div className="relative">
              <h3 className="font-display text-lg font-black text-white mb-1">Trouvez votre prochain expert</h3>
              <p className="text-white/55 text-sm">
                Des milliers de professionnels vérifiés, prêts à démarrer immédiatement.
              </p>
            </div>
            <Link to="/search"
              className="relative flex items-center gap-2 px-6 py-3 bg-secondary text-white text-sm font-bold rounded-xl hover:opacity-90 transition-opacity shadow-sm whitespace-nowrap shrink-0">
              <span className="material-symbols-outlined text-base">search</span>
              Explorer les experts
            </Link>
          </div>

        </div>
      </main>
    </div>
  );
}
