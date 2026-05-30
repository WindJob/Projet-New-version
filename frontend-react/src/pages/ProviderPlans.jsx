import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import Sidebar from '../components/Sidebar';
import PaymentModal from '../components/PaymentModal';
import { paymentAPI } from '../services/api';

// ── Plan definitions ───────────────────────────────────────────────────────────

const PLANS = [
  {
    id: 'standard',
    name: 'Standard',
    monthlyPrice: 0,
    description: 'Pour démarrer sur MENWork',
    badge: null,
    dark: false,
    accentClass: 'text-slate-600',
    borderClass: 'border-slate-200',
    bgClass: 'bg-white',
    iconBg: 'bg-slate-100',
    iconColor: 'text-slate-500',
    icon: 'person',
    features: [
      { label: '5 propositions / mois',              ok: true  },
      { label: 'Profil visible dans le marché',       ok: true  },
      { label: 'Messagerie client',                   ok: true  },
      { label: 'Badge Standard',                      ok: true  },
      { label: 'Analytics',                           ok: false },
      { label: 'Mise en avant dans les recherches',   ok: false },
      { label: 'Support prioritaire',                 ok: false },
      { label: 'Propositions illimitées',             ok: false },
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    monthlyPrice: 49000,
    description: 'Pour les prestataires actifs',
    badge: null,
    dark: false,
    accentClass: 'text-primary-container',
    borderClass: 'border-primary-container/50',
    bgClass: 'bg-blue-50/50',
    iconBg: 'bg-primary-container/10',
    iconColor: 'text-primary-container',
    icon: 'verified',
    features: [
      { label: '30 propositions / mois',              ok: true  },
      { label: 'Profil visible dans le marché',       ok: true  },
      { label: 'Messagerie client',                   ok: true  },
      { label: 'Badge Pro vérifié',                   ok: true  },
      { label: 'Analytics de base',                   ok: true  },
      { label: 'Priorité dans les recherches',        ok: true  },
      { label: 'Support prioritaire',                 ok: false },
      { label: 'Propositions illimitées',             ok: false },
    ],
  },
  {
    id: 'elite',
    name: 'Elite',
    monthlyPrice: 89000,
    description: 'Pour maximiser votre visibilité',
    badge: 'Populaire',
    dark: false,
    accentClass: 'text-primary-container',
    borderClass: 'border-primary-container',
    bgClass: 'bg-primary-container/5',
    iconBg: 'bg-primary-container',
    iconColor: 'text-white',
    icon: 'star',
    features: [
      { label: '60 propositions / mois',              ok: true  },
      { label: 'Profil visible dans le marché',       ok: true  },
      { label: 'Messagerie client',                   ok: true  },
      { label: 'Badge Elite ⭐',                      ok: true  },
      { label: 'Analytics avancées',                  ok: true  },
      { label: 'Top des résultats de recherche',      ok: true  },
      { label: 'Support 24/7',                        ok: true  },
      { label: 'Propositions illimitées',             ok: false },
    ],
  },
  {
    id: 'premium',
    name: 'Premium',
    monthlyPrice: 149000,
    description: 'Pour les experts du marché',
    badge: '🏆 Meilleur',
    dark: true,
    accentClass: 'text-amber-400',
    borderClass: 'border-slate-600',
    bgClass: 'bg-gradient-to-br from-slate-800 to-slate-900',
    iconBg: 'bg-amber-400',
    iconColor: 'text-slate-900',
    icon: 'workspace_premium',
    features: [
      { label: 'Propositions illimitées',             ok: true  },
      { label: 'Profil visible dans le marché',       ok: true  },
      { label: 'Messagerie client',                   ok: true  },
      { label: 'Badge Premium 🏆',                    ok: true  },
      { label: 'Analytics premium + exports',         ok: true  },
      { label: 'Position #1 dans les recherches',     ok: true  },
      { label: 'Support 24/7 + manager dédié',        ok: true  },
      { label: 'Accès anticipé nouvelles fonct.',     ok: true  },
    ],
  },
];

// Plan de test visible uniquement en environnement de développement
if (process.env.NODE_ENV === 'development') {
  PLANS.push({
    id: 'demo mtn test',
    name: 'Demo MTN Test',
    monthlyPrice: 25,
    description: 'Test paiement Mobile Money (25 XAF)',
    badge: '🧪 Demo',
    dark: false,
    accentClass: 'text-green-600',
    borderClass: 'border-green-300',
    bgClass: 'bg-green-50',
    iconBg: 'bg-green-100',
    iconColor: 'text-green-600',
    icon: 'science',
    features: [
      { label: 'Test MTN / Orange Money',   ok: true  },
      { label: 'Plan de démonstration',     ok: true  },
      { label: 'Non disponible en prod',    ok: false },
    ],
  });
}

const PLAN_ORDER = ['standard', 'pro', 'elite', 'premium', 'demo mtn test'];


// ── helpers ────────────────────────────────────────────────────────────────────

function fmt(n) {
  return n.toLocaleString('fr-FR');
}

function annualPrice(monthly) {
  // 20% de réduction pour l'abonnement annuel
  return Math.round(monthly * 12 * 0.8);
}

function planLevel(id) {
  return PLAN_ORDER.indexOf(id);
}

// ── component ──────────────────────────────────────────────────────────────────

export default function ProviderPlans() {
  const { user } = useSelector((s) => s.auth);

  const [currentPlanId, setCurrentPlanId] = useState('standard');
  const [billing, setBilling] = useState('monthly'); // 'monthly' | 'annual'
  const [selected, setSelected] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [success, setSuccess] = useState(false);
  const [loadingCurrent, setLoadingCurrent] = useState(true);
  // name (lowercase) → integer plan_id in DB
  const [planDbIds, setPlanDbIds] = useState({});
  // integer plan_id of the user's active subscription (from backend)
  const [activeDbPlanId, setActiveDbPlanId] = useState(null);

  // Fetch DB plan IDs (backend uses integers, frontend uses name slugs)
  useEffect(() => {
    paymentAPI.getPlans()
      .then((r) => {
        const map = {};
        (r.data || []).forEach(p => {
          map[p.name.toLowerCase()] = p.id;
        });
        setPlanDbIds(map);
      })
      .catch(() => {});
  }, []);

  // Fetch current active subscription (just the plan_id integer)
  useEffect(() => {
    if (!user?.id) { setLoadingCurrent(false); return; }
    paymentAPI.getSubscriptions(user.id, { status: 'active', limit: 5 })
      .then((r) => {
        const active = (r.data || [])[0];
        if (active?.plan_id) setActiveDbPlanId(active.plan_id);
      })
      .catch(() => {})
      .finally(() => setLoadingCurrent(false));
  }, [user?.id]);

  // Resolve activeDbPlanId → frontend slug once planDbIds is ready
  useEffect(() => {
    if (!activeDbPlanId || Object.keys(planDbIds).length === 0) return;
    // Build reverse map: integer id → lowercase name
    const reversed = Object.fromEntries(Object.entries(planDbIds).map(([k, v]) => [v, k]));
    const planName = reversed[activeDbPlanId];
    if (planName) {
      const matched = PLAN_ORDER.find(slug => planName.includes(slug));
      if (matched) setCurrentPlanId(matched);
    }
  }, [activeDbPlanId, planDbIds]);

  const currentPlan = PLANS.find((p) => p.id === currentPlanId) || PLANS[0];

  const price = (plan) =>
    billing === 'annual' ? annualPrice(plan.monthlyPrice) : plan.monthlyPrice;

  if (success) {
    return (
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <main className="ml-64 flex-1 flex items-center justify-center p-8">
          <div className="text-center max-w-sm">
            <div className="w-20 h-20 rounded-full bg-secondary/10 flex items-center justify-center mx-auto mb-5">
              <span className="material-symbols-outlined text-4xl text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
            </div>
            <h2 className="font-display text-2xl font-black text-on-surface mb-2">Abonnement activé !</h2>
            <p className="text-slate-500 text-sm mb-2">
              Votre forfait <span className="font-bold text-on-surface">{selected?.name}</span> est maintenant actif.
            </p>
            <p className="text-slate-400 text-xs mb-8">Votre visibilité est immédiatement boostée sur le marché MENWork.</p>
            <button
              onClick={() => { setSuccess(false); setSelected(null); }}
              className="px-7 py-3 bg-primary-container text-white rounded-xl font-bold hover:opacity-90 transition-opacity"
            >
              Retour aux forfaits
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />

      <main className="ml-64 flex-1 p-8">
        <div className="max-w-6xl mx-auto">

          {/* ── Breadcrumb ──────────────────────────────────────────────────── */}
          <nav className="flex items-center gap-2 text-xs text-slate-400 mb-6 uppercase tracking-widest font-bold">
            <span>Prestataire</span>
            <span className="material-symbols-outlined text-[13px]">chevron_right</span>
            <span className="text-primary-container">Forfaits de visibilité</span>
          </nav>

          {/* ── Header ──────────────────────────────────────────────────────── */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
            <div>
              <h1 className="font-display text-3xl font-black text-on-surface leading-none">
                Forfaits de Visibilité
              </h1>
              <p className="text-slate-500 mt-2 text-sm max-w-lg">
                Choisissez le plan qui correspond à votre niveau d'activité et boostez votre présence sur le marché.
              </p>
            </div>

            {/* Current plan pill */}
            {!loadingCurrent && (
              <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-2xl px-5 py-3 shadow-sm shrink-0">
                <div className={`w-9 h-9 rounded-xl ${currentPlan.iconBg} flex items-center justify-center`}>
                  <span className={`material-symbols-outlined text-base ${currentPlan.iconColor}`} style={{ fontVariationSettings: "'FILL' 1" }}>{currentPlan.icon}</span>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 uppercase font-bold leading-none">Forfait actuel</p>
                  <p className="font-black text-on-surface text-sm mt-0.5">{currentPlan.name}</p>
                </div>
                <span className="w-2 h-2 rounded-full bg-secondary ml-1 animate-pulse" />
              </div>
            )}
          </div>

          {/* ── Billing toggle ──────────────────────────────────────────────── */}
          <div className="flex justify-center mb-10">
            <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-2xl p-1 shadow-sm">
              {[
                { key: 'monthly', label: 'Mensuel' },
                { key: 'annual',  label: 'Annuel' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => setBilling(opt.key)}
                  className={`relative px-6 py-2 rounded-xl text-sm font-bold transition-all ${
                    billing === opt.key
                      ? 'bg-primary-container text-white shadow-sm'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {opt.label}
                  {opt.key === 'annual' && (
                    <span className="absolute -top-2.5 -right-2 bg-secondary text-white text-[9px] font-black px-1.5 py-0.5 rounded-full whitespace-nowrap">
                      −20%
                    </span>
                  )}
                </button>
              ))}
            </div>
            {billing === 'annual' && (
              <div className="ml-4 flex items-center gap-1.5 text-xs text-secondary font-bold self-center">
                <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>celebration</span>
                2 mois offerts
              </div>
            )}
          </div>

          {/* ── Plans grid ──────────────────────────────────────────────────── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-10">
            {PLANS.map((plan) => {
              const isCurrentPlan = plan.id === currentPlanId;
              const isSelected = selected?.id === plan.id;
              const isUpgrade = planLevel(plan.id) > planLevel(currentPlanId);
              const isDowngrade = planLevel(plan.id) < planLevel(currentPlanId);
              const displayPrice = price(plan);

              return (
                <div
                  key={plan.id}
                  onClick={() => !isCurrentPlan && setSelected(plan)}
                  className={`relative rounded-2xl border-2 p-6 transition-all cursor-pointer flex flex-col ${plan.bgClass} ${
                    isCurrentPlan
                      ? `${plan.borderClass} ring-2 ring-secondary/30 cursor-default`
                      : isSelected
                      ? `${plan.borderClass} ring-2 ring-primary-container/30 shadow-xl scale-[1.02]`
                      : `${plan.borderClass} hover:shadow-lg hover:scale-[1.01]`
                  }`}
                >
                  {/* Popular / Best badge */}
                  {plan.badge && (
                    <div className={`absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[10px] font-black whitespace-nowrap ${
                      plan.dark ? 'bg-amber-400 text-slate-900' : 'bg-primary-container text-white'
                    } shadow-md`}>
                      {plan.badge}
                    </div>
                  )}

                  {/* Current plan badge */}
                  {isCurrentPlan && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 flex items-center gap-1 px-3 py-1 rounded-full bg-secondary text-white text-[10px] font-black whitespace-nowrap shadow-md">
                      <span className="material-symbols-outlined text-xs" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                      Forfait actuel
                    </div>
                  )}

                  {/* Icon + name */}
                  <div className="flex items-center gap-3 mb-5">
                    <div className={`w-10 h-10 rounded-xl ${plan.iconBg} flex items-center justify-center`}>
                      <span className={`material-symbols-outlined text-lg ${plan.iconColor}`} style={{ fontVariationSettings: "'FILL' 1" }}>{plan.icon}</span>
                    </div>
                    <div>
                      <h3 className={`font-display font-black text-xl leading-none ${plan.dark ? 'text-white' : 'text-on-surface'}`}>{plan.name}</h3>
                      <p className={`text-xs mt-0.5 ${plan.dark ? 'text-slate-400' : 'text-slate-500'}`}>{plan.description}</p>
                    </div>
                  </div>

                  {/* Price */}
                  <div className="mb-5">
                    {plan.monthlyPrice === 0 ? (
                      <div className="flex items-end gap-1">
                        <span className={`text-4xl font-black ${plan.dark ? 'text-white' : plan.accentClass}`}>Gratuit</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-end gap-1">
                          <span className={`text-3xl font-black ${plan.dark ? 'text-white' : plan.accentClass}`}>
                            {fmt(displayPrice)}
                          </span>
                          <span className={`text-xs font-semibold mb-1 ${plan.dark ? 'text-slate-400' : 'text-slate-400'}`}>
                            FCFA{billing === 'annual' ? '/an' : '/mois'}
                          </span>
                        </div>
                        {billing === 'annual' && (
                          <p className={`text-[11px] mt-0.5 ${plan.dark ? 'text-amber-400' : 'text-secondary'} font-semibold`}>
                            Économisez {fmt(plan.monthlyPrice * 12 - displayPrice)} FCFA/an
                          </p>
                        )}
                        {billing === 'monthly' && (
                          <p className={`text-[11px] mt-0.5 ${plan.dark ? 'text-slate-500' : 'text-slate-400'}`}>
                            soit {fmt(annualPrice(plan.monthlyPrice))} FCFA/an (annuel)
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  {/* Features */}
                  <ul className="space-y-2 flex-1 mb-6">
                    {plan.features.map((f) => (
                      <li key={f.label} className="flex items-center gap-2 text-xs">
                        <span
                          className={`material-symbols-outlined text-sm shrink-0 ${
                            f.ok
                              ? plan.dark ? 'text-amber-400' : 'text-secondary'
                              : plan.dark ? 'text-slate-600' : 'text-slate-300'
                          }`}
                          style={{ fontVariationSettings: f.ok ? "'FILL' 1" : "'FILL' 0" }}
                        >
                          {f.ok ? 'check_circle' : 'cancel'}
                        </span>
                        <span className={`${f.ok ? (plan.dark ? 'text-slate-300' : 'text-slate-700') : (plan.dark ? 'text-slate-600' : 'text-slate-400')}`}>
                          {f.label}
                        </span>
                      </li>
                    ))}
                  </ul>

                  {/* CTA button */}
                  {isCurrentPlan ? (
                    <div className={`w-full py-2.5 rounded-xl text-sm font-bold text-center ${
                      plan.dark ? 'bg-white/10 text-slate-400' : 'bg-slate-100 text-slate-500'
                    } cursor-default`}>
                      Votre forfait actuel
                    </div>
                  ) : (
                    <button
                      onClick={(e) => { e.stopPropagation(); setSelected(plan); }}
                      className={`w-full py-2.5 rounded-xl text-sm font-bold transition-all ${
                        isSelected
                          ? plan.dark
                            ? 'bg-amber-400 text-slate-900'
                            : 'bg-primary-container text-white shadow-md shadow-primary-container/20'
                          : plan.dark
                          ? 'bg-white/10 text-white hover:bg-white/20 border border-white/20'
                          : isUpgrade
                          ? 'border-2 border-primary-container text-primary-container hover:bg-primary-container hover:text-white'
                          : 'border-2 border-slate-300 text-slate-500 hover:border-slate-400'
                      }`}
                    >
                      {isSelected ? '✓ Sélectionné' : isDowngrade ? 'Rétrograder' : `Passer à ${plan.name}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* ── Payment section ──────────────────────────────────────────────── */}
          {selected && selected.id !== currentPlanId && (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden mb-8">
              <div className="bg-gradient-to-r from-slate-800 to-slate-700 px-7 py-5 flex items-center justify-between">
                <div>
                  <p className="text-white/60 text-xs font-bold uppercase tracking-wider mb-0.5">
                    {planLevel(selected.id) > planLevel(currentPlanId) ? 'Mise à niveau vers' : 'Changement vers'}
                  </p>
                  <div className="flex items-baseline gap-2.5">
                    <h2 className="font-display font-black text-white text-xl">{selected.name}</h2>
                    <span className="text-white/40">·</span>
                    <span className="font-black text-white text-xl">
                      {selected.monthlyPrice === 0 ? 'Gratuit' : `${fmt(price(selected))} FCFA`}
                    </span>
                    {selected.monthlyPrice > 0 && (
                      <span className="text-white/50 text-xs">{billing === 'annual' ? '/an' : '/mois'}</span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setSelected(null)}
                  className="p-2 hover:bg-white/10 rounded-xl text-white/50 transition-colors"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>

              <div className="p-7">
                {selected.monthlyPrice === 0 ? (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-on-surface text-sm">Retour au forfait gratuit</p>
                      <p className="text-xs text-slate-400 mt-0.5">Votre profil restera visible mais avec des fonctionnalités limitées.</p>
                    </div>
                    <button
                      onClick={() => { setCurrentPlanId('standard'); setSelected(null); }}
                      className="px-7 py-3 border-2 border-slate-300 text-slate-600 rounded-xl font-bold hover:border-slate-400 transition-all"
                    >
                      Confirmer le changement
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Total</p>
                          {billing === 'annual' && (
                            <span className="bg-secondary/10 text-secondary text-[10px] font-bold px-2 py-0.5 rounded-full">
                              Vous économisez {fmt(selected.monthlyPrice * 12 - price(selected))} FCFA
                            </span>
                          )}
                        </div>
                        <div className="flex items-end gap-2 mb-3">
                          <p className="text-3xl font-black text-on-surface">{fmt(price(selected))}</p>
                          <p className="text-slate-400 text-sm mb-1 font-medium">
                            FCFA {billing === 'annual' ? '/ an' : '/ mois'}
                          </p>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-slate-400">
                          <div className="flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-sm text-yellow-500" style={{ fontVariationSettings: "'FILL' 1" }}>smartphone</span>
                            MTN Mobile Money
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-sm text-orange-500" style={{ fontVariationSettings: "'FILL' 1" }}>smartphone</span>
                            Orange Money
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-sm text-slate-400" style={{ fontVariationSettings: "'FILL' 1" }}>account_balance</span>
                            Virement bancaire
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => setShowModal(true)}
                        className="px-9 py-3.5 bg-primary-container text-white rounded-xl font-black shadow-lg shadow-primary-container/20 hover:opacity-90 active:scale-95 transition-all whitespace-nowrap shrink-0"
                      >
                        Procéder au paiement
                        <span className="material-symbols-outlined text-base align-middle ml-1.5">arrow_forward</span>
                      </button>
                    </div>
                    <div className="mt-5 flex items-center gap-2 text-xs text-slate-400">
                      <span className="material-symbols-outlined text-secondary text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>lock</span>
                      Paiement 100% sécurisé · Annulation possible à tout moment · Sans engagement
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Payment modal */}
          {showModal && selected && (
            <PaymentModal
              plan={{ ...selected, dbId: planDbIds[selected.id.toLowerCase()] ?? planDbIds[selected.name?.toLowerCase()] }}
              amount={price(selected)}
              billing={billing}
              userId={user?.id}
              onSuccess={() => {
                setShowModal(false);
                setCurrentPlanId(selected.id);
                setSuccess(true);
              }}
              onClose={() => setShowModal(false)}
            />
          )}

          {/* ── Feature comparison table ─────────────────────────────────────── */}
          {(() => {
            // Exclude dev-only plans from the comparison table
            const tablePlans = PLANS.filter(p => p.features.length >= 8);
            const TABLE_FEATURES = [
              'Propositions / mois',
              'Profil visible dans le marché',
              'Messagerie client',
              'Badge profil',
              'Analytics',
              'Priorité dans les recherches',
              'Support prioritaire',
              'Propositions illimitées',
            ];
            const TABLE_COUNTS = ['5/mois', '30/mois', '60/mois', 'Illimitées'];
            return (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                <div className="px-7 py-5 border-b border-slate-100 flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary-container">table_chart</span>
                  <h2 className="font-bold text-on-surface text-base">Comparaison des forfaits</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="text-left px-7 py-4 text-xs uppercase font-bold text-slate-400 tracking-wider w-64">Fonctionnalité</th>
                        {tablePlans.map((p) => (
                          <th key={p.id} className="px-4 py-4 text-center w-32">
                            <div className={`inline-flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl ${p.id === currentPlanId ? 'bg-secondary/10' : ''}`}>
                              <span className={`font-black text-sm ${p.id === currentPlanId ? 'text-secondary' : 'text-on-surface'}`}>{p.name}</span>
                              {p.id === currentPlanId && (
                                <span className="text-[9px] font-bold text-secondary uppercase">Actuel</span>
                              )}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {TABLE_FEATURES.map((feature, fi) => (
                        <tr key={feature} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-7 py-3.5 text-slate-600 font-medium text-xs">{feature}</td>
                          {tablePlans.map((p) => {
                            const f = p.features[fi];
                            return (
                              <td key={p.id} className="px-4 py-3.5 text-center">
                                {f?.ok ? (
                                  <span className="material-symbols-outlined text-secondary text-base mx-auto block" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                                ) : (
                                  <span className="material-symbols-outlined text-slate-200 text-base mx-auto block">cancel</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                      {/* Propositions row */}
                      <tr className="bg-slate-50/50">
                        <td className="px-7 py-3.5 text-slate-600 font-bold text-xs">Propositions incluses</td>
                        {tablePlans.map((p, i) => (
                          <td key={p.id} className="px-4 py-3.5 text-center">
                            <span className="text-xs font-black text-on-surface">{TABLE_COUNTS[i] ?? '—'}</span>
                          </td>
                        ))}
                      </tr>
                      {/* Price row */}
                      <tr className="border-t-2 border-slate-100">
                        <td className="px-7 py-4 text-slate-600 font-bold text-xs uppercase tracking-wider">Prix mensuel</td>
                        {tablePlans.map((p) => (
                          <td key={p.id} className="px-4 py-4 text-center">
                            <span className={`font-black text-sm ${p.id === currentPlanId ? 'text-secondary' : 'text-on-surface'}`}>
                              {p.monthlyPrice === 0 ? 'Gratuit' : `${fmt(p.monthlyPrice)} F`}
                            </span>
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}

        </div>
      </main>
    </div>
  );
}
