import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import clsx from 'clsx';
import Sidebar from '../components/Sidebar';
import { notificationAPI } from '../services/api';

/* ── types de notifications propres au client ───────────────────── */
const NOTIF_META = {
  message:          { icon: 'chat_bubble',       label: 'Message',          color: 'text-blue-600',           bg: 'bg-blue-50',              border: 'border-blue-200'            },
  mission_accepted: { icon: 'task_alt',           label: 'Mission acceptée', color: 'text-emerald-600',        bg: 'bg-emerald-50',           border: 'border-emerald-200'         },
  proposal_received:{ icon: 'assignment_turned_in',label: 'Proposition',    color: 'text-primary-container',  bg: 'bg-primary-container/10', border: 'border-primary-container/20'},
  system:           { icon: 'info',               label: 'Système',          color: 'text-slate-500',          bg: 'bg-slate-100',            border: 'border-slate-200'           },
};

const FILTERS = [
  { id: 'all',               label: 'Toutes',       icon: 'notifications'          },
  { id: 'unread',            label: 'Non lues',     icon: 'mark_email_unread'      },
  { id: 'message',           label: 'Messages',     icon: 'chat_bubble'            },
  { id: 'mission_accepted',  label: 'Missions',     icon: 'task_alt'               },
  { id: 'proposal_received', label: 'Propositions', icon: 'assignment_turned_in'   },
];

/* ── format time ────────────────────────────────────────────────── */
function fmtTime(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60)   return 'À l\'instant';
  if (diff < 3600) return `Il y a ${Math.floor(diff/60)} min`;
  if (diff < 86400) return `Il y a ${Math.floor(diff/3600)}h`;
  if (diff < 172800) return 'Hier';
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
}

/* ════════════════════════════════════════════════════════════════ */
export default function ClientNotifications() {
  const { user } = useSelector((s) => s.auth);
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [filter,        setFilter]        = useState('all');

  /* fetch — fallback sur mock */
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await notificationAPI.getNotifications(user?.id, { limit: 50 });
      const raw = res.data?.results || res.data || [];
      /* ne garder que les types client */
      const clientTypes = new Set(['message', 'mission_accepted', 'proposal_received', 'system']);
      const filtered = raw.filter((n) => clientTypes.has(n.type));
      setNotifications(filtered);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => { load(); }, [load]);

  /* mark one read */
  const markRead = useCallback(async (id) => {
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, is_read: true } : n));
    try { await notificationAPI.markAsRead(id); } catch { /* silent */ }
  }, []);

  /* mark all read */
  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    try { await notificationAPI.markAllAsRead(user?.id); } catch { /* silent */ }
  }, [user?.id]);

  /* delete one */
  const deleteNotif = useCallback(async (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    try { await notificationAPI.deleteNotification(id); } catch { /* silent */ }
  }, []);

  /* filtered list */
  const visible = useMemo(() => {
    if (filter === 'all')    return notifications;
    if (filter === 'unread') return notifications.filter((n) => !n.is_read);
    return notifications.filter((n) => n.type === filter);
  }, [notifications, filter]);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.is_read).length, [notifications]);

  /* group by day */
  const grouped = useMemo(() => {
    const groups = [];
    let currentDay = null;
    visible.forEach((n) => {
      const day = new Date(n.created_at).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
      if (day !== currentDay) { groups.push({ day, items: [] }); currentDay = day; }
      groups[groups.length - 1].items.push(n);
    });
    return groups;
  }, [visible]);

  return (
    <div className="flex min-h-screen bg-[#f0f2f5]">
      <Sidebar />

      <main className="ml-64 flex-1 flex flex-col min-h-screen">

        {/* ── HERO ── */}
        <div className="relative overflow-hidden px-8 pt-8 pb-6 shrink-0 min-h-[160px]"
          style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1920&q=80)', backgroundSize: 'cover', backgroundPosition: 'center 25%' }}>
          <div className="absolute inset-0 bg-gradient-to-br from-[#1E3A8A]/55 via-[#1a2744]/50 to-[#0d1829]/58" />
          <div className="max-w-4xl mx-auto relative" style={{ textShadow: '0 1px 8px rgba(0,0,0,0.8)' }}>
            <div className="flex items-center gap-2 mb-2">
              <span className="material-symbols-outlined text-white/40 text-[14px]">dashboard</span>
              <span className="text-white/40 text-xs">Tableau de bord</span>
              <span className="material-symbols-outlined text-white/30 text-[14px]">chevron_right</span>
              <span className="text-white/70 text-xs font-semibold">Notifications</span>
            </div>
            <div className="flex items-end justify-between gap-6">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h1 className="text-2xl font-black text-white font-display">Notifications</h1>
                  {unreadCount > 0 && (
                    <span className="px-2.5 py-0.5 bg-red-500 text-white text-xs font-black rounded-full">
                      {unreadCount} nouvelle{unreadCount > 1 ? 's' : ''}
                    </span>
                  )}
                </div>
                <p className="text-white/50 text-sm">Messages reçus et activité de vos missions.</p>
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={markAllRead}
                  className="flex items-center gap-2 px-4 py-2 bg-white/10 border border-white/20 text-white/80 rounded-xl text-xs font-bold hover:bg-white/20 transition-colors shrink-0"
                >
                  <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>done_all</span>
                  Tout marquer lu
                </button>
              )}
            </div>

            {/* filter chips */}
            <div className="flex gap-2 mt-5 overflow-x-auto pb-1 scrollbar-hide">
              {FILTERS.map((f) => {
                const count = f.id === 'unread'
                  ? unreadCount
                  : f.id === 'all'
                  ? notifications.length
                  : notifications.filter((n) => n.type === f.id).length;
                return (
                  <button
                    key={f.id}
                    onClick={() => setFilter(f.id)}
                    className={clsx(
                      'flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-all',
                      filter === f.id
                        ? 'bg-white text-primary-container shadow-sm'
                        : 'bg-white/10 text-white/70 border border-white/20 hover:bg-white/20'
                    )}
                  >
                    <span className="material-symbols-outlined text-[13px]"
                      style={{ fontVariationSettings: filter === f.id ? "'FILL' 1" : "'FILL' 0" }}>
                      {f.icon}
                    </span>
                    {f.label}
                    {count > 0 && (
                      <span className={clsx(
                        'ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-black',
                        filter === f.id ? 'bg-primary-container/10 text-primary-container' : 'bg-white/20 text-white'
                      )}>{count}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── LIST ── */}
        <div className="flex-1 px-8 py-6">
          <div className="max-w-4xl mx-auto">

            {loading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="bg-white rounded-2xl border border-slate-100 p-5 animate-pulse flex gap-4">
                    <div className="w-11 h-11 rounded-xl bg-slate-200 shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 bg-slate-200 rounded w-2/5" />
                      <div className="h-3 bg-slate-100 rounded w-3/4" />
                      <div className="h-3 bg-slate-100 rounded w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : visible.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-20 h-20 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center mb-5">
                  <span className="material-symbols-outlined text-4xl text-slate-300">notifications_off</span>
                </div>
                <h3 className="font-bold text-slate-700 text-lg mb-2">Aucune notification</h3>
                <p className="text-slate-400 text-sm max-w-xs">
                  {filter === 'unread'
                    ? 'Toutes vos notifications ont été lues.'
                    : 'Vous n\'avez pas encore de notifications dans cette catégorie.'}
                </p>
                {filter !== 'all' && (
                  <button
                    onClick={() => setFilter('all')}
                    className="mt-5 px-5 py-2 bg-primary-container text-white rounded-xl text-sm font-bold hover:opacity-90 transition-opacity"
                  >
                    Voir toutes les notifications
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                {grouped.map(({ day, items }) => (
                  <div key={day}>
                    {/* day label */}
                    <div className="flex items-center gap-3 mb-3">
                      <div className="h-px flex-1 bg-slate-200" />
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider whitespace-nowrap capitalize">{day}</span>
                      <div className="h-px flex-1 bg-slate-200" />
                    </div>

                    <div className="space-y-2">
                      {items.map((n) => {
                        const meta = NOTIF_META[n.type] || NOTIF_META.system;
                        return (
                          <div
                            key={n.id}
                            className={clsx(
                              'group relative flex items-start gap-4 p-5 rounded-2xl border cursor-pointer transition-all duration-200 hover:shadow-sm',
                              n.is_read
                                ? 'bg-white border-slate-100 hover:border-slate-200'
                                : 'bg-white border-l-4 border-l-primary-container border-slate-200 shadow-sm'
                            )}
                            onClick={() => {
                              markRead(n.id);
                              if (n.link) navigate(n.link);
                            }}
                          >
                            {/* unread dot */}
                            {!n.is_read && (
                              <span className="absolute top-5 right-5 w-2 h-2 rounded-full bg-primary-container" />
                            )}

                            {/* icon */}
                            <div className={clsx(
                              'w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border',
                              meta.bg, meta.border
                            )}>
                              <span className={clsx('material-symbols-outlined text-[20px]', meta.color)} style={{ fontVariationSettings: "'FILL' 1" }}>
                                {meta.icon}
                              </span>
                            </div>

                            {/* content */}
                            <div className="flex-1 min-w-0 pr-6">
                              <div className="flex items-start justify-between gap-2 mb-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className={clsx('text-sm font-bold', n.is_read ? 'text-slate-700' : 'text-slate-900')}>
                                    {n.title}
                                  </p>
                                  <span className={clsx(
                                    'text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0',
                                    meta.bg, meta.border, meta.color
                                  )}>
                                    {meta.label}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">{fmtTime(n.created_at)}</p>
                              </div>
                              <p className={clsx('text-xs leading-relaxed line-clamp-2', n.is_read ? 'text-slate-400' : 'text-slate-600')}>
                                {n.message}
                              </p>
                              {n.link && (
                                <p className="mt-2 text-[11px] font-semibold text-primary-container flex items-center gap-1">
                                  <span className="material-symbols-outlined text-[12px]">arrow_forward</span>
                                  {n.type === 'message' ? 'Ouvrir la conversation' : 'Voir la mission'}
                                </p>
                              )}
                            </div>

                            {/* actions — visible on hover */}
                            <div className="absolute top-4 right-4 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              {!n.is_read && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); markRead(n.id); }}
                                  className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
                                  title="Marquer comme lu"
                                >
                                  <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>mark_email_read</span>
                                </button>
                              )}
                              <button
                                onClick={(e) => { e.stopPropagation(); deleteNotif(n.id); }}
                                className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"
                                title="Supprimer"
                              >
                                <span className="material-symbols-outlined text-[15px]">close</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
