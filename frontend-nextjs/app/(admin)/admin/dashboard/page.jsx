'use client';
import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '@/components/Sidebar';
import { authAPI, paymentAPI, reviewAPI } from '@/services/api';

export default function AdminDashboard() {
  const { user } = useSelector(s => s.auth);
  const [stats,  setStats]  = useState({ users: '—', revenue: '—', reviews: '—', providers: '—' });
  const [loading,setLoading]= useState(true);

  useEffect(() => {
    Promise.all([
      authAPI.getUsers({ limit: 1 }).catch(() => ({ data: { total: 0 } })),
      paymentAPI.getRevenueStats().catch(() => ({ data: { total_revenue: 0 } })),
      reviewAPI.getGlobalStats().catch(() => ({ data: { total: 0 } })),
      authAPI.getUsers({ role: 'provider', limit: 1 }).catch(() => ({ data: { total: 0 } })),
    ]).then(([usersRes, revRes, reviewsRes, provsRes]) => {
      setStats({
        users:     String(usersRes.data?.total || 0),
        revenue:   `${Number(revRes.data?.total_revenue || 0).toLocaleString('fr-FR')} FCFA`,
        reviews:   String(reviewsRes.data?.total || 0),
        providers: String(provsRes.data?.total || 0),
      });
    }).finally(() => setLoading(false));
  }, []);

  const KPI_CARDS = [
    { label: 'Utilisateurs',       value: stats.users,     icon: 'people',      color: 'bg-blue-100 text-blue-600',    top: 'bg-blue-500'    },
    { label: 'Prestataires',       value: stats.providers, icon: 'badge',        color: 'bg-green-100 text-green-600',  top: 'bg-green-500'   },
    { label: 'Revenu total',       value: stats.revenue,   icon: 'payments',     color: 'bg-violet-100 text-violet-600',top: 'bg-violet-500'  },
    { label: 'Avis reçus',         value: stats.reviews,   icon: 'star',         color: 'bg-amber-100 text-amber-600',  top: 'bg-amber-500'   },
  ];

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <p className="text-on-surface-variant text-sm">Administration</p>
          <h1 className="font-display text-2xl font-black text-on-surface">Vue d'ensemble</h1>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="w-8 h-8 border-2 border-secondary border-t-transparent rounded-full animate-spin" /></div>
        ) : (
          <>
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
              {KPI_CARDS.map(card => (
                <div key={card.label} className="relative bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className={`absolute top-0 left-0 right-0 h-1 ${card.top}`} />
                  <div className="p-6 pt-7">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${card.color} mb-4`}>
                      <span className="material-symbols-outlined text-xl fill-icon">{card.icon}</span>
                    </div>
                    <p className="text-3xl font-black text-on-surface">{card.value}</p>
                    <p className="text-xs text-on-surface-variant font-semibold uppercase tracking-wider mt-1">{card.label}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick actions grid */}
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { to: '/admin/users',          icon: 'people',            label: 'Gestion des utilisateurs',  desc: 'Gérer les comptes clients et prestataires' },
                { to: '/admin/validation',     icon: 'verified_user',     label: 'Validation prestataires',   desc: 'Approuver les certifications en attente'   },
                { to: '/admin/categories',     icon: 'category',          label: 'Catégories',                desc: 'Gérer les catégories et sous-catégories'   },
                { to: '/admin/plans',          icon: 'workspace_premium', label: 'Forfaits',                  desc: 'Configurer les plans d\'abonnement'         },
                { to: '/admin/payments',       icon: 'payments',          label: 'Paiements',                 desc: 'Historique et suivi des transactions'       },
                { to: '/admin/reports',        icon: 'flag',              label: 'Signalements',              desc: 'Examiner les signalements des utilisateurs' },
                { to: '/admin/campaigns',      icon: 'campaign',          label: 'Campagnes',                 desc: 'Gérer les campagnes marketing'              },
                { to: '/admin/logs',           icon: 'history',           label: 'Journaux',                  desc: 'Consulter les journaux d\'activité'         },
                { to: '/admin/payment-config', icon: 'tune',              label: 'Config. paiements',         desc: 'Paramétrer les comptes bancaires'           },
              ].map(item => (
                <a key={item.to} href={item.to}
                  className="card p-5 hover:shadow-card-md transition-shadow cursor-pointer">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
                    <span className="material-symbols-outlined text-primary fill-icon">{item.icon}</span>
                  </div>
                  <h3 className="font-bold text-on-surface text-sm mb-1">{item.label}</h3>
                  <p className="text-xs text-on-surface-variant">{item.desc}</p>
                </a>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
