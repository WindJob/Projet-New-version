import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from '../components/Sidebar';
import { paymentAPI } from '../services/api';

const STATUS_CFG = {
  completed: { label: 'Complété',   cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: 'check_circle',  iconCls: 'text-emerald-600', bg: 'bg-emerald-100' },
  pending:   { label: 'En attente', cls: 'bg-amber-50 text-amber-700 border-amber-200',        icon: 'schedule',      iconCls: 'text-amber-600',   bg: 'bg-amber-100'   },
  failed:    { label: 'Échoué',     cls: 'bg-red-50 text-red-600 border-red-200',              icon: 'cancel',        iconCls: 'text-red-500',     bg: 'bg-red-100'     },
};

const PLAN_CFG = {
  'Premium': { cls: 'bg-violet-50 text-violet-700 border-violet-200', bar: 'bg-violet-500', icon: 'workspace_premium' },
  'Medium':  { cls: 'bg-blue-50 text-blue-700 border-blue-200',       bar: 'bg-blue-500',   icon: 'star'              },
  'Basic':   { cls: 'bg-sky-50 text-sky-700 border-sky-200',          bar: 'bg-sky-500',    icon: 'verified'          },
  'Standard':{ cls: 'bg-slate-100 text-slate-600 border-slate-200',   bar: 'bg-slate-400',  icon: 'verified'          },
};

const METHOD_CFG = {
  'Carte bancaire': { color: 'bg-slate-100 text-slate-700', icon: 'credit_card'   },
  'MTN Mobile Money': { color: 'bg-yellow-100 text-yellow-700', icon: 'phone_android' },
  'Orange Money':     { color: 'bg-orange-100 text-orange-700', icon: 'phone_android' },
  'Wave':             { color: 'bg-sky-100 text-sky-700',       icon: 'waves'         },
  'Démo':             { color: 'bg-purple-100 text-purple-700', icon: 'science'       },
};

function fmtAmt(amount, currency) {
  if (!amount && amount !== 0) return '—';
  if (currency === 'EUR') return `${Number(amount).toFixed(2)} €`;
  return `${Math.round(amount).toLocaleString('fr-FR')} FCFA`;
}

function normalizeMethod(raw) {
  if (!raw) return 'Autre';
  if (raw === 'card')  return 'Carte bancaire';
  if (raw === 'demo')  return 'Démo';
  return raw;
}

function fmtDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function AdminPayments() {
  const [payments,      setPayments]      = useState([]);
  const [revenueStats,  setRevenueStats]  = useState(null);
  const [loading,       setLoading]       = useState(true);
  const [statusFilter,  setStatusFilter]  = useState('all');
  const [search,        setSearch]        = useState('');
  const [selected,      setSelected]      = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [pmtRes, subsRes, plansRes, statsRes] = await Promise.all([
          paymentAPI.getPayments().catch(() => ({ data: [] })),
          paymentAPI.getSubscriptions().catch(() => ({ data: [] })),
          paymentAPI.getPlans().catch(() => ({ data: [] })),
          paymentAPI.getRevenueStats().catch(() => ({ data: null })),
        ]);

        const rawPmts  = Array.isArray(pmtRes.data)   ? pmtRes.data   : [];
        const rawSubs  = Array.isArray(subsRes.data)  ? subsRes.data  : [];
        const rawPlans = Array.isArray(plansRes.data) ? plansRes.data : [];

        const subMap  = Object.fromEntries(rawSubs.map(s  => [s.id,  s]));
        const planMap = Object.fromEntries(rawPlans.map(p => [p.id,  p]));

        const mapped = rawPmts.map(p => {
          const sub  = subMap[p.subscription_id];
          const plan = sub ? planMap[sub.plan_id] : null;
          const uid  = String(p.user_id || '').substring(0, 8);
          return {
            id:           String(p.id),
            ref:          `MNW-${new Date(p.created_at).getFullYear()}-${String(p.id).padStart(3, '0')}`,
            provider:     `Utilisateur ${uid}…`,
            plan:         plan?.name || '—',
            amount:       Number(p.amount) || 0,
            currency:     p.currency || 'XOF',
            method:       normalizeMethod(p.payment_method),
            status:       p.status || 'pending',
            date:         fmtDate(p.created_at),
            period_start: fmtDate(sub?.start_date),
            period_end:   fmtDate(sub?.end_date),
            raw:          p,
          };
        });

        setPayments(mapped);
        setRevenueStats(statsRes.data);
      } catch {
        /* silencieux */
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const completed = useMemo(() => payments.filter(p => p.status === 'completed'), [payments]);

  const isStandard = (plan) => (plan || '').toLowerCase() === 'standard';

  const stats = useMemo(() => {
    const paidCompleted = completed.filter(p => !isStandard(p.plan));
    const totalRevenue  = revenueStats?.total_revenue ?? paidCompleted.reduce((a, p) => a + p.amount, 0);
    const activeCount   = payments.filter(p => p.status === 'completed' && p.period_end !== '—').length;
    const pendingCount  = payments.filter(p => p.status === 'pending').length;
    return { totalRevenue, activeCount, pendingCount };
  }, [payments, completed, revenueStats]);

  const revenueByPlan = useMemo(() => {
    if (revenueStats?.revenue_by_plan) {
      return Object.entries(revenueStats.revenue_by_plan)
        .filter(([name]) => !isStandard(name))
        .map(([name, revenue]) => [name, { revenue, count: completed.filter(p => p.plan === name).length }])
        .sort((a, b) => b[1].revenue - a[1].revenue);
    }
    const acc = {};
    completed.filter(p => !isStandard(p.plan)).forEach(p => {
      if (!acc[p.plan]) acc[p.plan] = { revenue: 0, count: 0 };
      acc[p.plan].revenue += p.amount;
      acc[p.plan].count   += 1;
    });
    return Object.entries(acc).sort((a, b) => b[1].revenue - a[1].revenue);
  }, [completed, revenueStats]);

  const totalRevenue = revenueByPlan.reduce((a, [, v]) => a + v.revenue, 0);

  const filtered = useMemo(() =>
    payments.filter(p =>
      (statusFilter === 'all' || p.status === statusFilter) &&
      (p.provider.toLowerCase().includes(search.toLowerCase()) ||
       p.ref.toLowerCase().includes(search.toLowerCase())      ||
       p.plan.toLowerCase().includes(search.toLowerCase()))
    ),
  [payments, statusFilter, search]);

  const exportCSV = () => {
    const headers = ['Référence', 'Utilisateur', 'Forfait', 'Montant', 'Devise', 'Moyen de paiement', 'Statut', 'Date', 'Début période', 'Fin période'];
    const rows = payments.map(p => [
      p.ref, p.provider, p.plan, p.amount, p.currency,
      p.method, STATUS_CFG[p.status]?.label || p.status,
      p.date, p.period_start, p.period_end,
    ]);
    const csv = [headers, ...rows]
      .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `paiements_menwork_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="ml-60 flex-1 p-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black text-slate-900 leading-none">Revenus & Abonnements</h1>
            <p className="text-slate-500 mt-1.5 text-sm">Paiements des forfaits de visibilité souscrits par les prestataires.</p>
          </div>
          <button onClick={exportCSV} className="flex items-center gap-2 px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-50 transition-colors shadow-sm">
            <span className="material-symbols-outlined text-[18px] text-slate-500">download</span>
            Exporter CSV
          </button>
        </div>

        {/* Bandeau explicatif */}
        <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl mb-8">
          <span className="material-symbols-outlined text-blue-500 text-[20px] mt-0.5 shrink-0"
            style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
          <div>
            <p className="text-sm font-bold text-blue-900 mb-0.5">Modèle de revenus MENWork</p>
            <p className="text-xs text-blue-700 leading-relaxed">
              MENWork est une <strong>plateforme de mise en relation</strong> entre clients et prestataires.
              L'application ne prélève aucune commission sur les missions. Les seuls revenus perçus correspondent
              aux <strong>forfaits de visibilité</strong> souscrits par les prestataires pour apparaître dans les résultats de recherche.
            </p>
          </div>
        </div>

        {/* Stats */}
        {loading ? (
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm animate-pulse">
                <div className="w-11 h-11 rounded-xl bg-slate-200 mb-4" />
                <div className="h-6 bg-slate-200 rounded w-2/3 mb-1" />
                <div className="h-4 bg-slate-100 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Revenu total',         value: fmtAmt(stats.totalRevenue, 'XOF'),          icon: 'payments',          color: 'bg-emerald-600', sub: 'Paiements complétés'     },
              { label: 'Total transactions',   value: revenueStats?.total_transactions ?? completed.length, icon: 'receipt_long',      color: 'bg-blue-500',    sub: 'Paiements validés'      },
              { label: 'Abonnements actifs',   value: stats.activeCount,                           icon: 'workspace_premium', color: 'bg-violet-500',  sub: 'Actuellement actifs'    },
              { label: 'Paiements en attente', value: stats.pendingCount,                          icon: 'schedule',          color: 'bg-amber-500',   sub: 'Confirmation requise'   },
            ].map(s => (
              <div key={s.label} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${s.color}`}>
                  <span className="material-symbols-outlined text-white text-[20px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                </div>
                <p className="text-2xl font-black text-slate-900 leading-none mb-1">{s.value}</p>
                <p className="text-sm font-semibold text-slate-700 mb-0.5">{s.label}</p>
                <p className="text-xs text-slate-400">{s.sub}</p>
              </div>
            ))}
          </div>
        )}

        {/* Répartition par forfait */}
        {revenueByPlan.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 mb-8">
            <h2 className="font-bold text-slate-900 mb-5 flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-violet-500"
                style={{ fontVariationSettings: "'FILL' 1" }}>bar_chart</span>
              Répartition des revenus par forfait
            </h2>
            <div className="space-y-4">
              {revenueByPlan.map(([plan, data]) => {
                const cfg  = PLAN_CFG[plan] || PLAN_CFG['Standard'];
                const pct  = totalRevenue > 0 ? Math.round((data.revenue / totalRevenue) * 100) : 0;
                const currency = completed.find(p => p.plan === plan)?.currency || 'XOF';
                return (
                  <div key={plan}>
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`material-symbols-outlined text-[14px] ${plan === 'Premium' ? 'text-violet-600' : plan === 'Medium' ? 'text-blue-600' : 'text-slate-500'}`}
                          style={{ fontVariationSettings: "'FILL' 1" }}>{cfg.icon}</span>
                        <span className="text-sm font-bold text-slate-800">Forfait {plan}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${cfg.cls}`}>
                          {data.count} abonné{data.count !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-black text-slate-900">{fmtAmt(data.revenue, currency)}</span>
                        <span className="text-xs text-slate-400 ml-2">{pct}%</span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div className={`${cfg.bar} h-2 rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">

          {/* Liste des paiements */}
          <div className="xl:col-span-3 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">

            {/* Filtres */}
            <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-3 flex-wrap">
              <div className="flex-1 min-w-[180px] flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                <span className="material-symbols-outlined text-slate-400 text-[16px]">search</span>
                <input value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Utilisateur, référence, forfait…"
                  className="flex-1 bg-transparent text-sm text-slate-700 placeholder-slate-400 outline-none" />
              </div>
              {[
                { key: 'all',       label: 'Tous'      },
                { key: 'completed', label: 'Complétés' },
                { key: 'pending',   label: 'En attente'},
                { key: 'failed',    label: 'Échoués'   },
              ].map(f => (
                <button key={f.key} onClick={() => setStatusFilter(f.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    statusFilter === f.key ? 'bg-primary text-white border-primary' : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                  }`}>
                  {f.label}
                </button>
              ))}
            </div>

            <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {loading ? 'Chargement…' : `${filtered.length} paiement${filtered.length !== 1 ? 's' : ''}`}
            </div>

            {loading ? (
              <ul className="divide-y divide-slate-50">
                {[...Array(5)].map((_, i) => (
                  <li key={i} className="px-5 py-4 animate-pulse flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-slate-200 shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-3 bg-slate-200 rounded w-1/3" />
                      <div className="h-3 bg-slate-100 rounded w-1/2" />
                    </div>
                    <div className="h-4 bg-slate-200 rounded w-16" />
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="divide-y divide-slate-50">
                {filtered.map(tx => {
                  const st   = STATUS_CFG[tx.status] || STATUS_CFG.pending;
                  const pl   = PLAN_CFG[tx.plan]     || PLAN_CFG['Standard'];
                  const meth = METHOD_CFG[tx.method]  || { color: 'bg-slate-100 text-slate-600', icon: 'payments' };
                  return (
                    <li key={tx.id} onClick={() => setSelected(tx)}
                      className={`px-5 py-4 cursor-pointer hover:bg-slate-50 transition-colors ${
                        selected?.id === tx.id ? 'bg-emerald-50/40 border-r-2 border-r-emerald-500' : ''
                      }`}>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${st.bg}`}>
                            <span className={`material-symbols-outlined text-[17px] ${st.iconCls}`}
                              style={{ fontVariationSettings: "'FILL' 1" }}>{st.icon}</span>
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <p className="text-xs font-mono text-slate-400">{tx.ref}</p>
                              {tx.plan !== '—' && (
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${pl.cls}`}>
                                  {tx.plan}
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-semibold text-slate-900 truncate">{tx.provider}</p>
                            <div className="flex items-center gap-1 mt-0.5">
                              <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${meth.color}`}>
                                <span className="material-symbols-outlined text-[10px]">{meth.icon}</span>
                                {tx.method}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-black text-slate-900">{fmtAmt(tx.amount, tx.currency)}</p>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border mt-1 inline-block ${st.cls}`}>
                            {st.label}
                          </span>
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-2 ml-12">{tx.date}</p>
                    </li>
                  );
                })}
                {filtered.length === 0 && (
                  <li className="px-5 py-10 text-center text-slate-400 text-sm">
                    <span className="material-symbols-outlined text-3xl block mb-2 text-slate-300">payments</span>
                    {payments.length === 0 ? 'Aucun paiement enregistré' : 'Aucun paiement trouvé'}
                  </li>
                )}
              </ul>
            )}
          </div>

          {/* Panneau détail */}
          <div className="xl:col-span-2">
            {selected ? (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden sticky top-8">

                <div className="px-6 py-4 border-b border-slate-100">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-xs font-mono text-slate-400">{selected.ref}</p>
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${(STATUS_CFG[selected.status] || STATUS_CFG.pending).cls}`}>
                      {(STATUS_CFG[selected.status] || STATUS_CFG.pending).label}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-3">
                    <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700 font-black text-lg shrink-0">
                      <span className="material-symbols-outlined text-[22px]">person</span>
                    </div>
                    <div>
                      <p className="font-bold text-slate-900">{selected.provider}</p>
                      <p className="text-xs text-slate-400">Prestataire</p>
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-5">

                  <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 text-center">
                    <p className="text-xs text-emerald-700 font-bold uppercase tracking-wider mb-1">Montant payé</p>
                    <p className="text-3xl font-black text-emerald-800">{fmtAmt(selected.amount, selected.currency)}</p>
                  </div>

                  {selected.plan !== '—' && (() => {
                    const pl = PLAN_CFG[selected.plan] || PLAN_CFG['Standard'];
                    return (
                      <div className={`flex items-center gap-3 p-4 rounded-xl border-2 ${pl.cls}`}>
                        <span className={`material-symbols-outlined text-[22px]`}
                          style={{ fontVariationSettings: "'FILL' 1" }}>{pl.icon}</span>
                        <div>
                          <p className="font-black text-slate-900">Forfait {selected.plan}</p>
                          <p className="text-xs text-slate-500 mt-0.5">Abonnement mensuel de visibilité</p>
                        </div>
                      </div>
                    );
                  })()}

                  {(() => {
                    const meth = METHOD_CFG[selected.method] || { color: 'bg-slate-100 text-slate-700', icon: 'payments' };
                    return (
                      <div className="flex items-center gap-3 p-4 bg-slate-50 border border-slate-200 rounded-xl">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${meth.color}`}>
                          <span className="material-symbols-outlined text-[18px]"
                            style={{ fontVariationSettings: "'FILL' 1" }}>{meth.icon}</span>
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-800">{selected.method}</p>
                          <p className="text-xs text-slate-400">Moyen de paiement</p>
                        </div>
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'Date du paiement', value: selected.date         },
                      { label: 'Début période',    value: selected.period_start },
                      { label: 'Fin période',      value: selected.period_end   },
                      { label: 'Durée',            value: '30 jours'            },
                    ].map(item => (
                      <div key={item.label} className="bg-slate-50 border border-slate-100 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-400 uppercase font-bold mb-1">{item.label}</p>
                        <p className="text-sm font-semibold text-slate-800">{item.value}</p>
                      </div>
                    ))}
                  </div>

                  {selected.status === 'pending' && (
                    <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                      <span className="material-symbols-outlined text-amber-500 text-[16px] mt-0.5 shrink-0"
                        style={{ fontVariationSettings: "'FILL' 1" }}>schedule</span>
                      <div>
                        <p className="text-xs font-bold text-amber-800">Paiement en attente de confirmation</p>
                        <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
                          L'abonnement sera activé automatiquement dès validation du paiement.
                        </p>
                      </div>
                    </div>
                  )}
                  {selected.status === 'failed' && (
                    <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-xl">
                      <span className="material-symbols-outlined text-red-500 text-[16px] mt-0.5 shrink-0"
                        style={{ fontVariationSettings: "'FILL' 1" }}>cancel</span>
                      <div>
                        <p className="text-xs font-bold text-red-800">Paiement échoué</p>
                        <p className="text-xs text-red-700 mt-0.5 leading-relaxed">
                          La transaction a échoué. Le prestataire doit renouveler sa tentative de paiement.
                        </p>
                      </div>
                    </div>
                  )}
                  {selected.status === 'completed' && (
                    <div className="flex items-start gap-2 p-3 bg-emerald-50 border border-emerald-100 rounded-xl">
                      <span className="material-symbols-outlined text-emerald-500 text-[16px] mt-0.5 shrink-0"
                        style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      <div>
                        <p className="text-xs font-bold text-emerald-800">Abonnement actif</p>
                        <p className="text-xs text-emerald-700 mt-0.5">
                          Visibilité activée jusqu'au <strong>{selected.period_end}</strong>.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-16 text-center">
                <span className="material-symbols-outlined text-4xl text-slate-200"
                  style={{ fontVariationSettings: "'FILL' 1" }}>receipt_long</span>
                <p className="text-slate-400 text-sm mt-3">Sélectionnez un paiement</p>
              </div>
            )}
          </div>
        </div>

      </main>
    </div>
  );
}
