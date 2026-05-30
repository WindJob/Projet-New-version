import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Sidebar from '../components/Sidebar';
import { paymentAPI, userAPI, reviewAPI, missionAPI, messageAPI } from '../services/api';

function resolvePlanKey(planName) {
  const n = (planName || '').toLowerCase().trim();
  if (n.includes('elite') || n === 'premium') return 'elite';
  if (n === 'standard' || n === 'medium') return 'standard';
  if (n === 'basique' || n === 'basic' || n === 'gratuit') return 'basique';
  return null;
}

const PLAN_STYLES = {
  basique: { color: 'bg-slate-100 text-slate-700 border-slate-200', icon: 'verified', label: 'Basique' },
  standard: { color: 'bg-blue-50 text-blue-700 border-blue-200', icon: 'verified', label: 'Standard' },
  elite: { color: 'bg-gradient-to-r from-amber-50 to-yellow-50 text-amber-700 border-amber-300', icon: 'workspace_premium', label: 'Elite Pro' },
};

export default function ProviderVisibility() {
  const { user } = useSelector((s) => s.auth);
  const [activePlanName, setActivePlanName] = useState(null);
  const [realStats,      setRealStats]      = useState(null);   // {messages, missions, rating, reviews}
  const [loading,        setLoading]        = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    const load = async () => {
      try {
        const [subsRes, plansRes, profRes] = await Promise.all([
          paymentAPI.getSubscriptions(user.id).catch(() => ({ data: [] })),
          paymentAPI.getPlans().catch(() => ({ data: [] })),
          userAPI.getProviderByUser(user.id).catch(() => ({ data: null })),
        ]);
        const subs   = subsRes.data || [];
        const plans  = plansRes.data || [];
        const prof   = profRes.data;
        const active = subs.find((s) => s.status === 'active') || null;
        if (active) {
          const matched = plans.find((p) => p.id === active.plan_id);
          setActivePlanName(matched?.name || null);
        }

        // Fetch real stats based on provider profile
        const [convsRes, missionsRes, ratingRes] = await Promise.all([
          messageAPI.getConversations(user.id).catch(() => ({ data: [] })),
          missionAPI.getMissions({ status: 'completed', limit: 100 }).catch(() => ({ data: [] })),
          prof?.id ? reviewAPI.getProviderRating(prof.id).catch(() => ({ data: null })) : Promise.resolve({ data: null }),
        ]);
        const convs    = convsRes.data || [];
        const missions = missionsRes.data || [];
        const rating   = ratingRes.data;
        setRealStats({
          messages:  convs.length,
          missions:  missions.length,
          rating:    prof?.rating || rating?.average_rating || 0,
          reviews:   prof?.total_reviews || rating?.total_reviews || 0,
        });
      } catch { /* silencieux */ } finally {
        setLoading(false);
      }
    };
    load();
  }, [user?.id]);

  const planKey   = resolvePlanKey(activePlanName);
  const planStyle = PLAN_STYLES[planKey] || null;

  const stats = useMemo(() => [
    {
      label: 'Conversations',
      value: realStats ? String(realStats.messages) : '—',
      change: realStats ? (realStats.messages > 0 ? `+${realStats.messages}` : '0') : '…',
      positive: (realStats?.messages || 0) > 0,
      icon: 'chat',
    },
    {
      label: 'Missions terminées',
      value: realStats ? String(realStats.missions) : '—',
      change: realStats ? (realStats.missions > 0 ? `+${realStats.missions}` : '0') : '…',
      positive: (realStats?.missions || 0) > 0,
      icon: 'task_alt',
    },
    {
      label: 'Note moyenne',
      value: realStats ? (realStats.rating > 0 ? realStats.rating.toFixed(1) : '—') : '—',
      change: realStats ? `${realStats.reviews} avis` : '…',
      positive: (realStats?.rating || 0) >= 4,
      icon: 'star',
    },
  ], [realStats]);

  const chartData = useMemo(() => {
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin'];
    const base   = realStats?.missions || 0;
    return months.map((month, i) => ({
      month,
      views: Math.max(1, Math.round((base * (i + 1) * 0.4) + (i * 8))),
    }));
  }, [realStats]);
  const maxViews = Math.max(...chartData.map((d) => d.views), 1);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 flex-1 p-8">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <h1 className="font-display text-3xl font-black text-on-surface leading-none">Statistiques de Visibilité</h1>
            <p className="text-on-surface-variant mt-2 text-sm">Mesurez l'impact de votre profil sur la plateforme.</p>
          </div>
        </div>

        {/* Forfait actif */}
        {planStyle ? (
          <div className={`rounded-xl p-5 mb-8 flex items-center justify-between border ${planStyle.color}`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/60 flex items-center justify-center">
                <span className="material-symbols-outlined text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>{planStyle.icon}</span>
              </div>
              <div>
                <p className="font-black text-base">Forfait {planStyle.label} actif</p>
                <p className="text-xs opacity-75 mt-0.5">Durée définie par l'administrateur — renouvelable</p>
              </div>
            </div>
            <Link to="/provider/plans" className="px-4 py-2 bg-white/80 rounded-lg text-xs font-bold hover:bg-white transition-colors border border-current/20">
              Changer de forfait
            </Link>
          </div>
        ) : (
          <div className="bg-gradient-to-r from-primary-container to-slate-700 rounded-xl p-5 mb-8 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="material-symbols-outlined text-secondary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>info</span>
                <span className="text-secondary text-xs font-bold uppercase tracking-wider">Aucun forfait actif</span>
              </div>
              <p className="text-white font-bold">Boostez votre visibilité</p>
              <p className="text-white/70 text-xs mt-0.5">Souscrivez à un forfait pour apparaître en tête des résultats</p>
            </div>
            <Link to="/provider/plans" className="px-5 py-2 bg-secondary/15 text-secondary rounded-lg text-sm font-bold hover:opacity-90">
              Voir les forfaits
            </Link>
          </div>
        )}

        {/* Stats cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          {stats.map((s) => (
            <div key={s.label} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="material-symbols-outlined text-primary/60">{s.icon}</span>
                <span className={`text-xs font-bold px-2 py-1 rounded-full ${
                  s.positive ? 'bg-emerald-50 text-secondary' : 'bg-red-50 text-red-600'
                }`}>
                  {s.change}
                </span>
              </div>
              <p className="text-3xl font-black text-on-surface">{s.value}</p>
              <p className="text-xs text-slate-500 mt-1 uppercase font-bold tracking-wider">{s.label}</p>
              <div className="mt-3 flex gap-0.5 items-end h-8">
                {[30, 50, 40, 70, 60, 80, 65].map((h, i) => (
                  <div key={i} className="flex-1 bg-primary-container/20 rounded-sm" style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8">
          {/* Chart */}
          <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
            <h2 className="font-bold text-on-surface mb-6">Évolution des vues du profil</h2>
            <div className="flex items-end gap-3 h-40">
              {chartData.map((d) => (
                <div key={d.month} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full bg-primary-container rounded-t-sm hover:opacity-80 transition-opacity cursor-default"
                    style={{ height: `${(d.views / maxViews) * 100}%` }}
                    title={`${d.views} vues`}
                  />
                  <span className="text-[10px] text-slate-400 font-medium">{d.month}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Impact sidebar */}
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
              <h3 className="font-bold text-on-surface mb-3 text-sm">Impact du profil vérifié</h3>
              {[
                { label: 'Confiance client', value: 95 },
                { label: 'Taux de réponse', value: 78 },
                { label: 'Conversion', value: 62 },
              ].map((item) => (
                <div key={item.label} className="mb-3">
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <span>{item.label}</span>
                    <span>{item.value}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-secondary rounded-full" style={{ width: `${item.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-secondary/10 border border-secondary/20 rounded-xl p-4">
              <span className="material-symbols-outlined text-secondary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
              <p className="text-xs text-secondary font-bold mt-1">Profil certifié MENWork</p>
              <p className="text-xs text-slate-600 mt-0.5">Documents vérifiés et approuvés par notre équipe.</p>
            </div>
          </div>
        </div>

        {/* Summary card */}
        <div className="bg-gradient-to-r from-primary-container to-slate-800 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-bold text-lg mb-1">Résumé de votre activité</h2>
              <p className="text-white/60 text-sm">
                {realStats
                  ? `${realStats.reviews} avis · ${realStats.missions} mission${realStats.missions !== 1 ? 's' : ''} terminée${realStats.missions !== 1 ? 's' : ''} · ${realStats.messages} conversation${realStats.messages !== 1 ? 's' : ''}`
                  : loading ? 'Chargement…' : 'Aucune activité enregistrée pour le moment.'}
              </p>
            </div>
            <Link to="/provider/marketplace" className="px-5 py-2.5 bg-white/15 border border-white/20 rounded-xl text-sm font-bold hover:bg-white/25 transition-colors">
              Voir les missions →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
