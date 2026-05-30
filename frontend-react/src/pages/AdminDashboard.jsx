import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import clsx from 'clsx';
import { authAPI, reviewAPI, verificationAPI, paymentAPI } from '../services/api';

export default function AdminDashboard() {
  const [activeTab,    setActiveTab]    = useState('validations');
  const [users,        setUsers]        = useState([]);
  const [pendingDocs,  setPendingDocs]  = useState([]);
  const [globalStats,  setGlobalStats]  = useState(null);
  const [revenueStats, setRevenueStats] = useState(null);
  const [loading,      setLoading]      = useState(true);
  const [search,       setSearch]       = useState('');
  const [roleFilter,   setRoleFilter]   = useState('all');

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [usersRes, reviewStatsRes, revenueRes, docsRes] = await Promise.all([
          authAPI.getUsers({ limit: 50 }),
          reviewAPI.getGlobalStats(),
          paymentAPI.getRevenueStats(),
          verificationAPI.getDocuments(undefined, 'pending'),
        ]);
        setUsers(usersRes.data || []);
        setGlobalStats(reviewStatsRes.data);
        setRevenueStats(revenueRes.data);
        setPendingDocs(docsRes.data || []);
      } catch {}
      finally { setLoading(false); }
    })();
  }, []);

  const providers = users.filter((u) => u.role === 'provider');
  const clients   = users.filter((u) => u.role === 'client');

  const stats = [
    {
      icon: 'group', label: 'Utilisateurs', color: 'bg-blue-500',
      value: users.length,
      sub: `${clients.length} clients · ${providers.length} prestataires`,
    },
    {
      icon: 'engineering', label: 'Prestataires', color: 'bg-emerald-600',
      value: providers.length,
      sub: `${pendingDocs.length} document${pendingDocs.length !== 1 ? 's' : ''} en attente`,
    },
    {
      icon: 'payments', label: 'Revenus (total)', color: 'bg-violet-500',
      value: null,
      displayValue: `${(revenueStats?.total_revenue || 0).toLocaleString('fr-FR')} FCFA`,
      sub: `${revenueStats?.total_transactions || 0} transactions`,
    },
    {
      icon: 'star', label: 'Note moyenne', color: 'bg-amber-500',
      value: null,
      displayValue: (globalStats?.average_rating || 0).toFixed(1),
      sub: `${globalStats?.total_reviews || 0} avis au total`,
    },
  ];

  const filteredUsers = users.filter((u) => {
    const matchSearch = !search ||
      u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const handleApproveDoc = async (docId) => {
    try {
      await verificationAPI.verifyDocument(docId);
      setPendingDocs((prev) => prev.filter((d) => d.id !== docId));
    } catch {}
  };

  const STATUS_COLORS = {
    active:   'bg-emerald-50 text-emerald-700 border-emerald-200',
    inactive: 'bg-slate-100 text-slate-500 border-slate-200',
    pending:  'bg-amber-50 text-amber-600 border-amber-200',
  };
  const ROLE_COLORS = {
    provider: 'bg-blue-50 text-blue-700 border-blue-200',
    client:   'bg-slate-100 text-slate-600 border-slate-200',
    admin:    'bg-violet-50 text-violet-700 border-violet-200',
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir';
  const dateStr = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="ml-60 flex-1 p-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1">{dateStr}</p>
            <h1 className="text-3xl font-black text-slate-900 leading-none">{greeting}, Administrateur</h1>
            <p className="text-slate-500 mt-1.5 text-sm">Vue d'ensemble de la plateforme MENWork.</p>
          </div>
          {pendingDocs.length > 0 && (
            <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 border border-amber-200 rounded-xl text-sm font-bold">
              <span className="material-symbols-outlined text-base" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
              {pendingDocs.length} document{pendingDocs.length !== 1 ? 's' : ''} en attente
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
          {stats.map((s) => (
            <div key={s.label} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${s.color}`}>
                <span className="material-symbols-outlined text-white text-[20px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
              </div>
              {loading ? (
                <div className="space-y-2 animate-pulse">
                  <div className="h-7 bg-slate-200 rounded-lg w-3/4" />
                  <div className="h-3.5 bg-slate-100 rounded w-full" />
                  <div className="h-3 bg-slate-100 rounded w-2/3" />
                </div>
              ) : (
                <>
                  <p className="text-2xl font-black text-slate-900 leading-none mb-1">
                    {s.displayValue ?? String(s.value)}
                  </p>
                  <p className="text-sm font-semibold text-slate-700 mb-0.5">{s.label}</p>
                  <p className="text-xs text-slate-400">{s.sub}</p>
                </>
              )}
            </div>
          ))}
        </div>

        {/* Revenue by plan */}
        {revenueStats?.revenue_by_plan && Object.keys(revenueStats.revenue_by_plan).length > 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 mb-8">
            <h2 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-violet-500"
                style={{ fontVariationSettings: "'FILL' 1" }}>bar_chart</span>
              Revenus par forfait
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(revenueStats.revenue_by_plan).map(([plan, revenue]) => (
                <div key={plan} className="text-center p-4 bg-slate-50 border border-slate-100 rounded-xl">
                  <p className="text-xl font-black text-emerald-700">{revenue.toLocaleString('fr-FR')} F</p>
                  <p className="text-xs text-slate-500 mt-0.5 font-medium">{plan}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="flex border-b border-slate-100 overflow-x-auto">
            {[
              { id: 'validations', label: 'Validations en attente', badge: pendingDocs.length || null },
              { id: 'users',       label: 'Utilisateurs',           badge: null                       },
            ].map((tab) => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={clsx(
                  'flex items-center gap-2 px-6 py-4 text-sm font-semibold whitespace-nowrap transition-colors border-b-2 shrink-0',
                  activeTab === tab.id
                    ? 'text-emerald-700 border-emerald-600 bg-emerald-50/50'
                    : 'text-slate-500 border-transparent hover:text-slate-700 hover:bg-slate-50'
                )}>
                {tab.label}
                {tab.badge != null && tab.badge > 0 && (
                  <span className={clsx('px-2 py-0.5 rounded-full text-xs font-bold',
                    activeTab === tab.id ? 'bg-emerald-600 text-white' : 'bg-amber-100 text-amber-700')}>
                    {tab.badge}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Validations */}
          {activeTab === 'validations' && (
            <div>
              {loading ? (
                <div className="p-10 text-center">
                  <span className="material-symbols-outlined text-3xl text-slate-300 animate-spin">progress_activity</span>
                </div>
              ) : pendingDocs.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-4">
                    <span className="material-symbols-outlined text-2xl text-emerald-500"
                      style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                  </div>
                  <p className="font-bold text-slate-800">Aucune validation en attente</p>
                  <p className="text-slate-400 text-sm mt-1">Tous les documents ont été examinés.</p>
                </div>
              ) : (
                <>
                  <div className="px-6 py-3.5 bg-amber-50 border-b border-amber-100 flex items-center gap-3">
                    <span className="material-symbols-outlined text-amber-600 text-[18px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                    <p className="text-sm text-amber-800">
                      <strong>{pendingDocs.length} document{pendingDocs.length !== 1 ? 's' : ''}</strong> en attente de validation.
                    </p>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {pendingDocs.map((doc) => (
                      <div key={doc.id} className="p-5 hover:bg-slate-50 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="w-11 h-11 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 font-black text-base shrink-0">
                            {doc.document_type?.[0]?.toUpperCase() || 'D'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-slate-900 text-sm">{doc.document_name}</p>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-0.5">
                              <span className="capitalize">{doc.document_type?.replace('_', ' ')}</span>
                              <span>·</span>
                              <span>Utilisateur : {String(doc.user_id).slice(0, 8)}…</span>
                              <span>·</span>
                              <span>{new Date(doc.uploaded_at).toLocaleDateString('fr-FR')}</span>
                            </div>
                          </div>
                          <button onClick={() => handleApproveDoc(doc.id)}
                            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 transition-colors shrink-0">
                            <span className="material-symbols-outlined text-[14px]"
                              style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                            Valider
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Users */}
          {activeTab === 'users' && (
            <div>
              <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-3 flex-wrap">
                <div className="flex-1 min-w-[180px] flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                  <span className="material-symbols-outlined text-slate-400 text-[16px]">search</span>
                  <input value={search} onChange={(e) => setSearch(e.target.value)}
                    placeholder="Rechercher un utilisateur…"
                    className="flex-1 bg-transparent text-sm text-slate-700 placeholder-slate-400 outline-none" />
                </div>
                {[
                  { key: 'all',      label: 'Tous'         },
                  { key: 'client',   label: 'Clients'      },
                  { key: 'provider', label: 'Prestataires' },
                  { key: 'admin',    label: 'Admins'       },
                ].map((f) => (
                  <button key={f.key} onClick={() => setRoleFilter(f.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      roleFilter === f.key ? 'bg-primary text-white border-primary' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                    }`}>
                    {f.label}
                  </button>
                ))}
              </div>

              {loading ? (
                <div className="p-10 text-center text-slate-400">Chargement…</div>
              ) : filteredUsers.length === 0 ? (
                <div className="p-10 text-center text-slate-400 text-sm">Aucun utilisateur trouvé.</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => (
                    <div key={u.id || u.email} className="px-5 py-3.5 flex items-center gap-4 hover:bg-slate-50 hover:shadow-sm transition-all">
                      <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-sm shrink-0">
                        {(u.full_name || u.email || 'U')[0].toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-slate-900">{u.full_name || 'Inconnu'}</p>
                        <p className="text-xs text-slate-400">{u.email}</p>
                      </div>
                      <span className={`capitalize text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${ROLE_COLORS[u.role] || ROLE_COLORS.client}`}>
                        {u.role === 'provider' ? 'Prestataire' : u.role === 'admin' ? 'Admin' : 'Client'}
                      </span>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${STATUS_COLORS[u.is_active ? 'active' : 'inactive']}`}>
                        {u.is_active ? 'Actif' : 'Inactif'}
                      </span>
                      <span className="text-xs text-slate-400 shrink-0">
                        {u.created_at ? new Date(u.created_at).toLocaleDateString('fr-FR') : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
