'use client';
import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { notificationAPI } from '@/services/api';

const TYPE_ICONS = { mission: 'rocket_launch', message: 'chat', payment: 'payments', system: 'info', review: 'star' };

export default function ClientNotifications() {
  const { user }    = useSelector(s => s.auth);
  const [notifs,    setNotifs]    = useState([]);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    notificationAPI.getNotifications(user.id)
      .then(r => setNotifs(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.id]);

  const markAll = async () => {
    await notificationAPI.markAllAsRead(user.id).catch(() => {});
    setNotifs(prev => prev.map(n => ({ ...n, read: true })));
  };

  const markOne = async (id) => {
    await notificationAPI.markAsRead(id).catch(() => {});
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const unreadCount = notifs.filter(n => !n.read).length;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar variant="light" />
      <main className="ml-64 flex-1 px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-2xl font-black text-on-surface">Notifications</h1>
            <p className="text-on-surface-variant text-sm mt-1">{unreadCount} non lue{unreadCount > 1 ? 's' : ''}</p>
          </div>
          {unreadCount > 0 && (
            <button onClick={markAll} className="flex items-center gap-2 px-4 py-2 border border-outline rounded-xl text-sm font-semibold text-on-surface hover:bg-surface-secondary transition-colors">
              <span className="material-symbols-outlined text-base">done_all</span>
              Tout marquer comme lu
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
        ) : notifs.length === 0 ? (
          <div className="card p-16 text-center">
            <span className="material-symbols-outlined text-5xl text-on-surface-variant/20 block mb-4">notifications_none</span>
            <p className="text-on-surface-variant">Aucune notification</p>
          </div>
        ) : (
          <div className="card overflow-hidden">
            {notifs.map((n, i) => (
              <div key={n.id}
                className={`flex items-start gap-4 px-5 py-4 transition-colors cursor-pointer ${!n.read ? 'bg-primary/3' : ''} ${i < notifs.length - 1 ? 'border-b border-outline/50' : ''} hover:bg-surface-secondary`}
                onClick={() => !n.read && markOne(n.id)}
              >
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${!n.read ? 'bg-primary/10' : 'bg-surface-secondary'}`}>
                  <span className={`material-symbols-outlined text-base ${!n.read ? 'text-primary fill-icon' : 'text-on-surface-variant'}`}>
                    {TYPE_ICONS[n.type] || 'notifications'}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm ${!n.read ? 'font-semibold text-on-surface' : 'text-on-surface-variant'}`}>{n.message || n.title}</p>
                  <p className="text-xs text-on-surface-variant/60 mt-0.5">
                    {n.created_at ? new Date(n.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : ''}
                  </p>
                </div>
                {!n.read && <span className="w-2 h-2 rounded-full bg-primary mt-2 shrink-0" />}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
