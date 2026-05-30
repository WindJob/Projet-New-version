'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSelector } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { userAPI, paymentAPI, missionAPI, notificationAPI, messageAPI } from '@/services/api';

const CATEGORY_ICONS = {
  'Informatique & Tech': 'computer', 'Design & Créativité': 'draw',
  'Marketing & Comm.':   'ads_click', default: 'work_history',
};
const PLAN_META = {
  standard: { label: 'Standard',  icon: 'verified',          color: 'from-blue-500 to-blue-700'    },
  pro:      { label: 'Pro',       icon: 'verified_user',     color: 'from-blue-600 to-indigo-700'  },
  elite:    { label: 'Elite',     icon: 'workspace_premium', color: 'from-indigo-600 to-purple-700' },
  premium:  { label: 'Premium',   icon: 'diamond',           color: 'from-emerald-500 to-teal-600'  },
};
const QUICK_LINKS = [
  { icon: 'storefront',    label: 'Marché des missions', to: '/provider/marketplace', color: 'bg-blue-100 text-blue-600'      },
  { icon: 'folder_shared', label: 'Mon Portfolio',       to: '/provider/portfolio',   color: 'bg-emerald-100 text-emerald-600' },
  { icon: 'bar_chart',     label: 'Visibilité',          to: '/provider/visibility',  color: 'bg-sky-100 text-sky-600'        },
  { icon: 'forum',         label: 'Messages',            to: '/messages',             color: 'bg-violet-100 text-violet-600'  },
];

function greeting() { const h = new Date().getHours(); return h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir'; }

function StarRating({ value }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(s => (
        <span key={s} className="material-symbols-outlined text-base"
          style={{ fontVariationSettings: s <= Math.round(value) ? "'FILL' 1" : "'FILL' 0", color: s <= Math.round(value) ? '#f59e0b' : '#d1d5db' }}>star</span>
      ))}
      <span className="ml-1.5 text-2xl font-black text-slate-800">{Number(value || 0).toFixed(1)}</span>
    </div>
  );
}

function resolvePlanKey(n) {
  const s = (n ?? '').toLowerCase().trim();
  if (s.includes('premium')) return 'premium';
  if (s.includes('elite'))   return 'elite';
  if (s.includes('pro'))     return 'pro';
  if (s.includes('standard'))return 'standard';
  return null;
}

export default function ProviderDashboard() {
  const { user } = useSelector(s => s.auth);
  const [profile,        setProfile]        = useState(null);
  const [activePlanName, setActivePlanName] = useState(null);
  const [missions,       setMissions]       = useState([]);
  const [stats, setStats] = useState({ missionsAccepted: '—', unreadMessages: '—', unreadNotifications: '—', rating: 0, totalReviews: 0 });

  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      try {
        const [profRes, subsRes, notifRes, missionsRes, plansRes, convsRes] = await Promise.all([
          userAPI.getProviderByUser(user.id).catch(() => ({ data: null })),
          paymentAPI.getSubscriptions(user.id).catch(() => ({ data: [] })),
          notificationAPI.getUnreadCount(user.id).catch(() => ({ data: { unread_count: 0 } })),
          missionAPI.getMissions({ status: 'open', limit: 4 }).catch(() => ({ data: [] })),
          paymentAPI.getPlans().catch(() => ({ data: [] })),
          messageAPI.getConversations(user.id).catch(() => ({ data: [] })),
        ]);
        const prof  = profRes.data;
        const subs  = subsRes.data || [];
        const plans = plansRes.data || [];
        const active = subs.find(s => s.status === 'active');
        const matched = active ? plans.find(p => p.id === active.plan_id) : null;
        setProfile(prof);
        setActivePlanName(matched?.name || null);
        const unreadMsgs = (convsRes.data || []).reduce((a, c) => a + (Number(c.unread_count) || 0), 0);
        setStats({
          missionsAccepted: String(0), unreadMessages: String(unreadMsgs),
          unreadNotifications: String(notifRes.data?.unread_count ?? 0),
          rating: prof?.rating || 0, totalReviews: prof?.total_reviews || 0,
        });
        setMissions((missionsRes.data || []).slice(0, 4));
      } catch {}
    })();
  }, [user?.id]);

  const planKey  = resolvePlanKey(activePlanName);
  const planMeta = planKey ? PLAN_META[planKey] : null;
  const initials = (user?.full_name || 'P').split(/\s+/).map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const profileFields = [profile?.title, profile?.bio, profile?.phone, user?.email].filter(Boolean);
  const profilePct    = Math.min(100, profileFields.length * 25);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="ml-64 flex-1 overflow-y-auto">
        {/* Hero */}
        <div className="relative overflow-hidden px-10 py-12 min-h-[220px]"
          style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=1920&q=80)', backgroundSize: 'cover', backgroundPosition: 'center 30%' }}>
          <div className="absolute inset-0" style={{ background: 'linear-gradient(to bottom, rgba(30,58,138,0.55) 0%, rgba(30,58,138,0.80) 100%)' }} />
          <div className="relative flex items-center justify-between gap-8" style={{ textShadow: '0 1px 8px rgba(0,0,0,0.8)' }}>
            <div className="flex items-center gap-5">
              <div className="relative shrink-0">
                {profile?.avatar_url || user?.avatar_url ? (
                  <img src={profile?.avatar_url || user?.avatar_url} alt={user?.full_name} className="w-16 h-16 rounded-2xl object-cover shadow-lg ring-2 ring-white/30" />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-white text-2xl font-black shadow-lg">{initials}</div>
                )}
                {planKey && (
                  <div className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-lg bg-emerald-500 flex items-center justify-center shadow-lg">
                    <span className="material-symbols-outlined text-white text-xs fill-icon">{planMeta?.icon || 'verified'}</span>
                  </div>
                )}
              </div>
              <div>
                <p className="text-white/80 text-sm font-semibold mb-0.5">{greeting()},</p>
                <h1 className="font-display font-black text-white text-2xl leading-tight">{user?.full_name || 'Prestataire'}</h1>
                <p className="text-white/80 text-sm mt-1">{profile?.title || 'Complétez votre profil pour maximiser votre visibilité'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 px-4 py-3 bg-white/15 border border-white/20 rounded-xl backdrop-blur-sm shrink-0">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/30 border border-emerald-400/30 flex items-center justify-center">
                <span className="material-symbols-outlined text-emerald-300 text-base fill-icon">{planMeta?.icon || 'workspace_premium'}</span>
              </div>
              <div>
                <p className="text-white/80 text-[10px] font-bold uppercase tracking-wider leading-none">Forfait actif</p>
                <p className="text-white text-sm font-black leading-tight mt-0.5">{planMeta ? planMeta.label : 'Standard'}{!planMeta && <span className="ml-1.5 text-[10px] font-medium text-emerald-300">gratuit</span>}</p>
              </div>
            </div>
          </div>
          <div className="relative mt-8 grid grid-cols-3 gap-3">
            {[
              { label: 'Propositions envoyées', value: '—',             icon: 'send'         },
              { label: "Taux d'acceptation",    value: '—',             icon: 'percent'      },
              { label: 'Profil complété',        value: `${profilePct}%`, icon: 'person_check' },
            ].map(m => (
              <div key={m.label} className="flex items-center gap-3 bg-white/10 border border-white/15 rounded-xl px-4 py-3 backdrop-blur-sm">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-white/80 text-base">{m.icon}</span>
                </div>
                <div>
                  <p className="text-white font-black text-sm leading-none">{m.value}</p>
                  <p className="text-white/80 text-[11px] mt-0.5">{m.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="px-8 py-8 space-y-8">
          {/* KPI cards */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-5">
            {[
              { icon: 'handshake',     label: 'Missions acceptées', value: stats.missionsAccepted,    badge: 'Actif',   badgeCls: 'bg-emerald-100 text-emerald-700', iconCls: 'bg-blue-100 text-blue-600',    top: 'bg-blue-500'   },
              { icon: 'forum',         label: 'Messages non lus',   value: stats.unreadMessages,       badge: null,      badgeCls: '',                               iconCls: 'bg-sky-100 text-sky-600',      top: 'bg-sky-400'    },
              { icon: 'notifications', label: 'Notifications',      value: stats.unreadNotifications,  badge: null,      badgeCls: '',                               iconCls: 'bg-violet-100 text-violet-600',top: 'bg-violet-400' },
              { icon: 'star',          label: 'Note moyenne',       value: null,                       badge: `${stats.totalReviews} avis`, badgeCls: 'bg-amber-100 text-amber-700', iconCls: 'bg-amber-100 text-amber-600', top: 'bg-amber-400' },
            ].map(card => (
              <div key={card.label} className="relative bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden">
                <div className={`absolute top-0 left-0 right-0 h-1 ${card.top}`} />
                <div className="p-5 pt-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${card.iconCls}`}>
                      <span className="material-symbols-outlined text-xl fill-icon">{card.icon}</span>
                    </div>
                    {card.badge && <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${card.badgeCls}`}>{card.badge}</span>}
                  </div>
                  {card.value !== null
                    ? <p className="font-display text-4xl font-black text-slate-800 leading-none mb-1">{card.value}</p>
                    : <StarRating value={stats.rating} />}
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">{card.label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Main grid */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Missions feed */}
            <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center">
                    <span className="material-symbols-outlined text-blue-600 text-base fill-icon">notifications_active</span>
                  </div>
                  <div>
                    <h2 className="font-black text-slate-800 text-base">Nouvelles missions</h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">Missions correspondant à votre profil</p>
                  </div>
                </div>
                <Link href="/provider/marketplace" className="flex items-center gap-1.5 text-xs font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-xl transition-colors">
                  Voir tout <span className="material-symbols-outlined text-sm">chevron_right</span>
                </Link>
              </div>
              {missions.length === 0 ? (
                <div className="py-16 text-center">
                  <span className="material-symbols-outlined text-4xl text-slate-300 fill-icon">inbox</span>
                  <p className="text-sm text-slate-400 mt-2">Aucune mission disponible pour l'instant</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {missions.map(m => (
                    <div key={m.id} className="px-6 py-4 hover:bg-slate-50 transition-colors flex items-start gap-4 group">
                      <div className="w-11 h-11 rounded-xl bg-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                        <span className="material-symbols-outlined text-blue-600 text-base fill-icon">
                          {CATEGORY_ICONS[m.category] || CATEGORY_ICONS.default}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 leading-snug line-clamp-1">{m.title}</p>
                        {m.category && <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 mt-1 inline-block">{m.category}</span>}
                        {m.budget && <p className="text-sm font-black text-emerald-600 mt-1">{typeof m.budget === 'number' ? m.budget.toLocaleString('fr-FR') + ' FCFA' : m.budget}</p>}
                      </div>
                      <Link href="/provider/marketplace"
                        className="shrink-0 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-black hover:bg-blue-700 transition-all shadow-sm opacity-0 group-hover:opacity-100">
                        Postuler
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right column */}
            <div className="space-y-5">
              {/* Plan card */}
              <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${planMeta ? planMeta.color : 'from-blue-600 to-blue-800'} shadow-md p-5`}>
                <div className="absolute top-0 right-0 w-28 h-28 rounded-full bg-white/10 -translate-y-1/2 translate-x-1/4" />
                <div className="relative">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
                      <span className="material-symbols-outlined text-white text-xl fill-icon">{planMeta?.icon || 'workspace_premium'}</span>
                    </div>
                    <div>
                      <p className="text-white/60 text-[11px] font-bold uppercase tracking-wider">Forfait de visibilité</p>
                      <p className="text-white font-black text-lg leading-tight">{planMeta ? planMeta.label : 'Standard'}{!planMeta && <span className="ml-1.5 text-sm font-medium text-white/60">gratuit</span>}</p>
                    </div>
                  </div>
                  {!planMeta && <p className="text-white/60 text-xs leading-relaxed mb-4">Souscrivez un forfait pour apparaître en tête des résultats et décrocher plus de missions.</p>}
                  <Link href="/provider/plans" className="block w-full text-center py-2.5 bg-white text-blue-700 rounded-xl text-sm font-black hover:bg-blue-50 transition-colors shadow-sm">
                    {planMeta ? 'Changer de forfait' : 'Voir les forfaits'}
                  </Link>
                </div>
              </div>

              {/* Quick links */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <h3 className="font-black text-slate-800 text-sm mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-blue-600 text-base fill-icon">bolt</span>
                  Accès rapide
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  {QUICK_LINKS.map(l => (
                    <Link key={l.to} href={l.to} className="flex flex-col items-center gap-2 p-3.5 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/50 transition-all">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${l.color}`}>
                        <span className="material-symbols-outlined text-base fill-icon">{l.icon}</span>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-600 text-center leading-tight">{l.label}</span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Profile completion */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-black text-slate-800 text-sm">Profil complété</h3>
                  <span className="text-sm font-black text-emerald-600">{profilePct}%</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-4">
                  <div className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full transition-all duration-700" style={{ width: `${profilePct}%` }} />
                </div>
                {[
                  { label: 'Titre professionnel', done: !!profile?.title, to: '/provider/settings' },
                  { label: 'Biographie',          done: !!profile?.bio,   to: '/provider/settings' },
                  { label: 'Téléphone',           done: !!profile?.phone, to: '/provider/settings' },
                  { label: 'Vérification',        done: false,            to: '/provider/verification' },
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                    <div className="flex items-center gap-2">
                      <span className={`material-symbols-outlined text-sm ${item.done ? 'text-emerald-500' : 'text-slate-300'} fill-icon`}>
                        {item.done ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                      <span className={`text-xs font-medium ${item.done ? 'text-slate-700' : 'text-slate-400'}`}>{item.label}</span>
                    </div>
                    {!item.done && <Link href={item.to} className="text-[10px] font-black text-blue-600 hover:underline">Compléter →</Link>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
