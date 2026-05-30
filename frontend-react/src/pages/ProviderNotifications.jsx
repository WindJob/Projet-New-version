import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '../components/Sidebar';
import { notificationAPI } from '../services/api';

// ── Constants ─────────────────────────────────────────────────────────────────

const NOTIF_META = {
  mission_update: { icon: 'work',             label: 'Mission',      color: 'text-primary', bg: 'bg-primary-container/10', border: 'border-primary-container/20' },
  message:        { icon: 'chat_bubble',      label: 'Message',      color: 'text-secondary',          bg: 'bg-secondary/10',          border: 'border-secondary/20'         },
  payment:        { icon: 'payments',         label: 'Paiement',     color: 'text-purple-600',          bg: 'bg-purple-50',             border: 'border-purple-200'           },
  opportunity:    { icon: 'stars',            label: 'Opportunité',  color: 'text-amber-600',           bg: 'bg-amber-50',              border: 'border-amber-200'            },
  verification:   { icon: 'verified_user',    label: 'Vérification', color: 'text-green-600',           bg: 'bg-green-50',              border: 'border-green-200'            },
  system:         { icon: 'info',             label: 'Système',      color: 'text-blue-600',            bg: 'bg-blue-50',               border: 'border-blue-200'             },
};

const FILTERS = [
  { id: 'all',       label: 'Toutes',   icon: 'notifications'     },
  { id: 'unread',    label: 'Non lues', icon: 'mark_email_unread' },
  { id: 'mission',   label: 'Missions', icon: 'work'              },
  { id: 'message',   label: 'Messages', icon: 'chat_bubble'       },
  { id: 'payment',   label: 'Paiements',icon: 'payments'          },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60)     return 'À l\'instant';
  if (diff < 3600)   return `Il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400)  return `Il y a ${Math.floor(diff / 3600)} h`;
  if (diff < 172800) return 'Hier';
  if (diff < 604800) return `Il y a ${Math.floor(diff / 86400)} j`;
  return new Date(dateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
}

function groupByDate(notifs) {
  const now     = new Date();
  const today   = now.toDateString();
  const yest    = new Date(now - 86400000).toDateString();
  const weekAgo = new Date(now - 7 * 86400000);
  const groups  = [
    { key: 'today',     label: 'Aujourd\'hui',   items: [] },
    { key: 'yesterday', label: 'Hier',            items: [] },
    { key: 'week',      label: 'Cette semaine',   items: [] },
    { key: 'older',     label: 'Plus tôt',        items: [] },
  ];
  notifs.forEach((n) => {
    const d = new Date(n.created_at);
    if (d.toDateString() === today)   groups[0].items.push(n);
    else if (d.toDateString() === yest) groups[1].items.push(n);
    else if (d >= weekAgo)            groups[2].items.push(n);
    else                              groups[3].items.push(n);
  });
  return groups.filter((g) => g.items.length > 0);
}

function getNotifMeta(type) {
  if (!type) return NOTIF_META.system;
  const key = Object.keys(NOTIF_META).find((k) => type.includes(k));
  return NOTIF_META[key] || NOTIF_META.system;
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function NotifSkeleton() {
  return (
    <div className="flex items-start gap-4 px-6 py-5 animate-pulse">
      <div className="w-11 h-11 rounded-2xl bg-outline-variant/10 shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 bg-outline-variant/15 rounded-full w-2/5" />
        <div className="h-3 bg-outline-variant/10 rounded-full w-4/5" />
        <div className="h-3 bg-outline-variant/10 rounded-full w-3/5" />
      </div>
      <div className="h-3 bg-outline-variant/10 rounded-full w-12 shrink-0 mt-1" />
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function ProviderNotifications() {
  const { user } = useSelector((s) => s.auth);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading]             = useState(true);
  const [filter, setFilter]               = useState('all');
  const [marking, setMarking]             = useState(false);
  const [deletingId, setDeletingId]       = useState(null);

  // ── load ───────────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!user?.id) return;
    notificationAPI.getNotifications(user.id)
      .then((r) => {
        const data = r.data;
        const list = Array.isArray(data) ? data : (data?.notifications || data?.items || []);
        setNotifications(list);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  // ── derived ────────────────────────────────────────────────────────────────

  const unreadCount = useMemo(() => notifications.filter((n) => !n.is_read).length, [notifications]);
  const readCount   = useMemo(() => notifications.filter((n) => n.is_read).length,  [notifications]);

  const filtered = useMemo(() => {
    switch (filter) {
      case 'unread':  return notifications.filter((n) => !n.is_read);
      case 'mission': return notifications.filter((n) => n.type?.includes('mission'));
      case 'message': return notifications.filter((n) => n.type?.includes('message'));
      case 'payment': return notifications.filter((n) => n.type?.includes('payment'));
      default:        return notifications;
    }
  }, [notifications, filter]);

  const groups = useMemo(() => groupByDate(filtered), [filtered]);

  // ── actions ────────────────────────────────────────────────────────────────

  const handleMarkRead = useCallback(async (id) => {
    setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, is_read: true } : n));
    try { await notificationAPI.markAsRead(id); } catch {}
  }, []);

  const handleMarkAllRead = useCallback(async () => {
    if (marking || !unreadCount) return;
    setMarking(true);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    try { await notificationAPI.markAllAsRead(user?.id); } catch {}
    setMarking(false);
  }, [marking, unreadCount, user?.id]);

  const handleDelete = useCallback(async (id) => {
    setDeletingId(id);
    try { await notificationAPI.deleteNotification(id); } catch {}
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    setDeletingId(null);
  }, []);

  // ── render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />

      <main className="ml-64 flex-1 min-w-0">

        {/* ── Hero ──────────────────────────────────────────── */}
        <div className="relative overflow-hidden px-8 py-10 min-h-[160px]"
          style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1920&q=80)', backgroundSize: 'cover', backgroundPosition: 'center 30%' }}>
          <div className="absolute inset-0 bg-[#1E3A8A]/70" />
          <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-white/5 pointer-events-none" />
          <div className="absolute -bottom-8 left-1/3 w-36 h-36 rounded-full bg-white/5 pointer-events-none" />
          <div className="relative flex items-center justify-between" style={{ textShadow: '0 1px 8px rgba(0,0,0,0.8)' }}>
            <div className="flex items-center gap-5">
              <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-white text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>
                  notifications_active
                </span>
              </div>
              <div>
                <div className="flex items-center gap-3 mb-0.5">
                  <h1 className="text-white font-black text-xl font-display leading-none">Notifications</h1>
                  {unreadCount > 0 && (
                    <span className="px-2.5 py-0.5 bg-secondary/15 text-primary text-xs font-black rounded-full animate-pulse">
                      {unreadCount} non lu{unreadCount > 1 ? 'es' : 'e'}
                    </span>
                  )}
                </div>
                <p className="text-white/50 text-sm">Restez informé de toute activité sur votre compte</p>
              </div>
            </div>
            {unreadCount > 0 && (
              <button onClick={handleMarkAllRead} disabled={marking}
                className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-sm font-semibold rounded-xl transition-all disabled:opacity-50">
                {marking
                  ? <span className="material-symbols-outlined text-base animate-spin">sync</span>
                  : <span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>done_all</span>
                }
                Tout marquer comme lu
              </button>
            )}
          </div>

          {/* Stats row */}
          <div className="relative mt-6 grid grid-cols-3 gap-3 max-w-lg">
            {[
              { label: 'Total',    value: notifications.length, icon: 'notifications',       color: 'text-white/70'         },
              { label: 'Non lues', value: unreadCount,           icon: 'mark_email_unread',   color: 'text-secondary-light' },
              { label: 'Lues',     value: readCount,             icon: 'done_all',            color: 'text-white/50'         },
            ].map(({ label, value, icon, color }) => (
              <div key={label} className="bg-white/8 border border-white/10 rounded-xl px-4 py-3 flex items-center gap-3">
                <span className={`material-symbols-outlined text-lg ${color}`} style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
                <div>
                  <p className="text-white font-black text-lg leading-none">{value}</p>
                  <p className="text-white/40 text-[10px] font-semibold mt-0.5">{label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Content ────────────────────────────────────────── */}
        <div className="px-8 py-6">

          {/* Filter tabs */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex gap-1 bg-white border border-outline/70 rounded-xl p-1.5 shadow-sm w-fit flex-wrap">
              {FILTERS.map((f) => {
                const count = f.id === 'unread' ? unreadCount
                  : f.id === 'mission' ? notifications.filter((n) => n.type?.includes('mission')).length
                  : f.id === 'message' ? notifications.filter((n) => n.type?.includes('message')).length
                  : f.id === 'payment' ? notifications.filter((n) => n.type?.includes('payment')).length
                  : notifications.length;
                return (
                  <button key={f.id} onClick={() => setFilter(f.id)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                      filter === f.id ? 'bg-primary-container text-white shadow-sm' : 'text-on-surface-variant hover:bg-background'
                    }`}>
                    <span className="material-symbols-outlined text-base">{f.icon}</span>
                    {f.label}
                    {count > 0 && (
                      <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                        filter === f.id ? 'bg-white/20 text-white' : 'bg-primary-container/10 text-primary'
                      }`}>{count}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notification list */}
          {loading ? (
            <div className="bg-white rounded-2xl border border-outline/70 shadow-sm overflow-hidden divide-y divide-outline">
              {Array.from({ length: 5 }).map((_, i) => <NotifSkeleton key={i} />)}
            </div>
          ) : filtered.length === 0 ? (
            /* Empty state */
            <div className="bg-white rounded-2xl border border-outline/70 shadow-sm p-16 text-center">
              <div className="w-20 h-20 rounded-3xl bg-background flex items-center justify-center mx-auto mb-5">
                <span className="material-symbols-outlined text-4xl text-on-surface-variant/20">
                  {filter === 'unread' ? 'done_all' : 'notifications_off'}
                </span>
              </div>
              <p className="text-on-surface font-bold text-base mb-1">
                {filter === 'unread' ? 'Toutes les notifications sont lues' : 'Aucune notification'}
              </p>
              <p className="text-on-surface-variant/60 text-sm">
                {filter === 'unread'
                  ? 'Vous êtes à jour ! Revenez plus tard.'
                  : 'Les nouvelles notifications apparaîtront ici.'}
              </p>
              {filter !== 'all' && (
                <button onClick={() => setFilter('all')}
                  className="mt-5 px-5 py-2 bg-primary-container/10 text-primary text-sm font-semibold rounded-xl hover:bg-primary-container/15 transition-colors">
                  Voir toutes les notifications
                </button>
              )}
            </div>
          ) : (
            /* Grouped list */
            <div className="space-y-6">
              {groups.map((group) => (
                <div key={group.key}>
                  {/* Group header */}
                  <div className="flex items-center gap-3 mb-3">
                    <p className="text-[11px] font-black text-on-surface-variant uppercase tracking-widest">{group.label}</p>
                    <div className="flex-1 h-px bg-outline-variant/15" />
                    <span className="text-[10px] text-on-surface-variant/40 font-semibold">{group.items.length}</span>
                  </div>

                  {/* Group cards */}
                  <div className="bg-white rounded-2xl border border-outline/70 shadow-sm overflow-hidden divide-y divide-outline">
                    {group.items.map((notif) => {
                      const meta = getNotifMeta(notif.type);
                      const isDeleting = deletingId === notif.id;
                      return (
                        <div key={notif.id}
                          onClick={() => !notif.is_read && handleMarkRead(notif.id)}
                          className={`relative flex items-start gap-4 px-6 py-4 transition-all group ${
                            !notif.is_read
                              ? 'bg-primary-container/[0.03] hover:bg-primary-container/[0.06] cursor-pointer'
                              : 'hover:bg-background/50'
                          } ${isDeleting ? 'opacity-40 scale-[0.99]' : ''}`}>

                          {/* Unread indicator */}
                          {!notif.is_read && (
                            <div className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-primary-container" />
                          )}

                          {/* Type icon */}
                          <div className={`w-11 h-11 rounded-2xl ${meta.bg} border ${meta.border} flex items-center justify-center shrink-0 mt-0.5 shadow-sm`}>
                            <span className={`material-symbols-outlined text-lg ${meta.color}`} style={{ fontVariationSettings: "'FILL' 1" }}>
                              {meta.icon}
                            </span>
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-3 mb-1">
                              <p className={`text-sm leading-snug ${!notif.is_read ? 'font-bold text-on-surface' : 'font-semibold text-on-surface/80'}`}>
                                {notif.title || 'Notification'}
                              </p>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${meta.bg} ${meta.color} ${meta.border}`}>
                                  {meta.label}
                                </span>
                              </div>
                            </div>
                            <p className="text-xs text-on-surface-variant/70 leading-relaxed line-clamp-2">
                              {notif.message || notif.body || ''}
                            </p>
                            <p className="text-[10px] text-on-surface-variant/40 font-medium mt-2 flex items-center gap-1">
                              <span className="material-symbols-outlined text-[11px]">schedule</span>
                              {timeAgo(notif.created_at)}
                            </p>
                          </div>

                          {/* Actions */}
                          <div className="flex items-center gap-1.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                            {!notif.is_read && (
                              <button
                                onClick={(e) => { e.stopPropagation(); handleMarkRead(notif.id); }}
                                title="Marquer comme lu"
                                className="w-8 h-8 rounded-lg bg-secondary/10 hover:bg-secondary/20 text-secondary flex items-center justify-center transition-colors">
                                <span className="material-symbols-outlined text-base">done</span>
                              </button>
                            )}
                            <button
                              onClick={(e) => { e.stopPropagation(); handleDelete(notif.id); }}
                              title="Supprimer"
                              disabled={isDeleting}
                              className="w-8 h-8 rounded-lg hover:bg-error/10 text-on-surface-variant/30 hover:text-error flex items-center justify-center transition-colors disabled:opacity-30">
                              <span className="material-symbols-outlined text-base">
                                {isDeleting ? 'hourglass_empty' : 'delete'}
                              </span>
                            </button>
                          </div>

                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Bottom tip */}
              <div className="flex items-center gap-2 text-xs text-on-surface-variant/40 pb-2">
                <span className="material-symbols-outlined text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                Cliquez sur une notification non lue pour la marquer comme lue. Survolez pour afficher les actions.
              </div>
            </div>
          )}
        </div>

      </main>
    </div>
  );
}
