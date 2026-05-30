import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import { paymentAPI } from '../services/api';

const INIT_PROMOS = [
  { id: 1, name: "Lancement Côte d'Ivoire", discount: '30%', code: 'CI2025',    expires: '31/12/2025', active: true  },
  { id: 2, name: 'Référencement prestataire', discount: '15%', code: 'REFER15',  expires: '—',          active: true  },
  { id: 3, name: 'Saisonnière Ramadan',       discount: '20%', code: 'RAMADAN20',expires: '15/04/2026', active: false },
];

const MOBILE_MONEY_INIT = [
  { label: 'MTN Mobile Money', country: 'CI / GH / CM', icon: 'phone_android', active: true,  color: 'bg-yellow-50 border-yellow-200'  },
  { label: 'Orange Money',     country: 'CI / SN / ML', icon: 'phone_android', active: true,  color: 'bg-orange-50 border-orange-200'  },
  { label: 'Wave',             country: 'SN / CI',      icon: 'waves',         active: false, color: 'bg-blue-50 border-blue-200'      },
  { label: 'Moov Money',       country: 'CI / BF / TG', icon: 'phone_android', active: false, color: 'bg-purple-50 border-purple-200'  },
];

const EMPTY_PLAN_FORM = { name: '', price: '', duration_days: 30, features: '', description: '' };
const EMPTY_PROMO_FORM = { name: '', discount: '', code: '', expires: '', active: true };

export default function AdminPlans() {
  const [plans,       setPlans]       = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [activeTab,   setActiveTab]   = useState('plans');
  const [promos,      setPromos]      = useState(INIT_PROMOS);
  const [mobileMoneyList, setMobileMoneyList] = useState(MOBILE_MONEY_INIT);

  // Plan form
  const [showPlanForm,  setShowPlanForm]  = useState(false);
  const [editingPlan,   setEditingPlan]   = useState(null);
  const [planForm,      setPlanForm]      = useState(EMPTY_PLAN_FORM);
  const [savingPlan,    setSavingPlan]    = useState(false);

  // Promo form
  const [showPromoForm, setShowPromoForm] = useState(false);
  const [editingPromo,  setEditingPromo]  = useState(null);
  const [promoForm,     setPromoForm]     = useState(EMPTY_PROMO_FORM);
  const [savingPromo,   setSavingPromo]   = useState(false);

  useEffect(() => {
    paymentAPI.getPlans()
      .then((r) => setPlans(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // ── Plans ──────────────────────────────────────────────
  const openCreatePlan = () => {
    setEditingPlan(null);
    setPlanForm(EMPTY_PLAN_FORM);
    setShowPlanForm(true);
  };

  const openEditPlan = (plan) => {
    setEditingPlan(plan);
    setPlanForm({
      name:          plan.name || '',
      price:         String(plan.price || ''),
      duration_days: plan.duration_days || 30,
      features:      Array.isArray(plan.features) ? plan.features.join(', ') : (plan.features || ''),
      description:   plan.description || '',
    });
    setShowPlanForm(true);
  };

  const handleSavePlan = async (e) => {
    e.preventDefault();
    setSavingPlan(true);
    try {
      const data = { ...planForm, price: parseFloat(planForm.price) || 0, duration_days: Number(planForm.duration_days) || 30 };
      if (editingPlan) {
        try { await paymentAPI.updatePlan(editingPlan.id, data); } catch {}
        setPlans((prev) => prev.map((p) => p.id === editingPlan.id ? { ...p, ...data } : p));
      } else {
        const res = await paymentAPI.createPlan(data);
        setPlans((prev) => [...prev, res?.data || { id: Date.now(), ...data }]);
      }
      setShowPlanForm(false);
    } catch {}
    finally { setSavingPlan(false); }
  };

  const handleDeletePlan = (id) => {
    if (!window.confirm('Supprimer ce forfait ? Cette action est irréversible.')) return;
    paymentAPI.deletePlan(id).catch(() => {});
    setPlans((prev) => prev.filter((p) => p.id !== id));
  };

  // ── Promos ─────────────────────────────────────────────
  const openCreatePromo = () => {
    setEditingPromo(null);
    setPromoForm(EMPTY_PROMO_FORM);
    setShowPromoForm(true);
  };

  const openEditPromo = (p) => {
    setEditingPromo(p);
    setPromoForm({ name: p.name, discount: p.discount, code: p.code, expires: p.expires, active: p.active });
    setShowPromoForm(true);
  };

  const handleSavePromo = (e) => {
    e.preventDefault();
    setSavingPromo(true);
    if (editingPromo) {
      setPromos((prev) => prev.map((p) => p.id === editingPromo.id ? { ...p, ...promoForm } : p));
    } else {
      setPromos((prev) => [...prev, { id: Date.now(), ...promoForm }]);
    }
    setShowPromoForm(false);
    setSavingPromo(false);
  };

  const togglePromoActive = (id) =>
    setPromos((prev) => prev.map((p) => p.id === id ? { ...p, active: !p.active } : p));

  const deletePromo = (id) => {
    if (!window.confirm('Supprimer cette promotion ?')) return;
    setPromos((prev) => prev.filter((p) => p.id !== id));
  };

  const toggleMobileMoney = (label) =>
    setMobileMoneyList((prev) => prev.map((m) => m.label === label ? { ...m, active: !m.active } : m));

  const tabs = [
    { id: 'plans',        label: 'Forfaits Visibilité', icon: 'workspace_premium' },
    { id: 'promos',       label: 'Promotions',          icon: 'local_offer'       },
    { id: 'mobile_money', label: 'Mobile Money',        icon: 'phone_android'     },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="ml-60 flex-1 p-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black text-slate-900 leading-none">Forfaits & Paiements</h1>
            <p className="text-slate-500 mt-1.5 text-sm">Gérez les forfaits de visibilité, promotions et moyens de paiement.</p>
          </div>
          {activeTab === 'plans' && (
            <button onClick={openCreatePlan}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-700 text-white rounded-xl font-bold text-sm hover:bg-emerald-800 transition-colors shadow-sm">
              <span className="material-symbols-outlined text-[18px]">add</span>
              Nouveau forfait
            </button>
          )}
          {activeTab === 'promos' && (
            <button onClick={openCreatePromo}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-700 text-white rounded-xl font-bold text-sm hover:bg-emerald-800 transition-colors shadow-sm">
              <span className="material-symbols-outlined text-[18px]">add</span>
              Nouvelle promotion
            </button>
          )}
        </div>

        {/* Warning */}
        <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl mb-6">
          <span className="material-symbols-outlined text-amber-600 text-[20px]"
            style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
          <p className="text-sm text-amber-800">
            <strong>Attention :</strong> toute modification des forfaits affecte les abonnements actifs. Procédez avec précaution.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-slate-100 border border-slate-200 rounded-xl p-1 w-fit">
          {tabs.map((t) => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                activeTab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}>
              <span className={`material-symbols-outlined text-[15px] ${activeTab === t.id ? 'text-emerald-600' : 'text-slate-400'}`}
                style={activeTab === t.id ? { fontVariationSettings: "'FILL' 1" } : {}}>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>

        {/* ── Forfaits ── */}
        {activeTab === 'plans' && (
          loading ? (
            <div className="text-center py-20">
              <span className="material-symbols-outlined text-4xl text-slate-300 animate-spin">progress_activity</span>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    {['Forfait', 'Prix (FCFA)', 'Durée', 'Fonctionnalités', 'Statut', 'Actions'].map((h) => (
                      <th key={h} className="text-left px-5 py-3.5 text-xs font-bold text-slate-400 uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {plans.map((plan) => (
                    <tr key={plan.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">{plan.name}</p>
                        {plan.description && <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{plan.description}</p>}
                      </td>
                      <td className="px-5 py-4 font-bold text-slate-900">{(plan.price || 0).toLocaleString('fr-FR')}</td>
                      <td className="px-5 py-4 text-slate-500">{plan.duration_days || 30} jours</td>
                      <td className="px-5 py-4 text-slate-500 max-w-[180px]">
                        <p className="text-xs line-clamp-2">
                          {Array.isArray(plan.features) ? plan.features.join(', ') : (plan.features || '—')}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold px-2.5 py-0.5 rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Actif
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1">
                          <button onClick={() => openEditPlan(plan)}
                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Modifier">
                            <span className="material-symbols-outlined text-sm">edit</span>
                          </button>
                          <button onClick={() => handleDeletePlan(plan.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Supprimer">
                            <span className="material-symbols-outlined text-sm">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {plans.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-12 text-slate-400">
                        <span className="material-symbols-outlined text-3xl block mb-2 text-slate-300">workspace_premium</span>
                        Aucun forfait configuré
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )
        )}

        {/* ── Promotions ── */}
        {activeTab === 'promos' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {promos.map((p) => (
              <div key={p.id}
                className={`bg-white rounded-2xl border-2 p-5 shadow-sm transition-all ${
                  p.active ? 'border-emerald-200' : 'border-slate-200 opacity-70'
                }`}>
                <div className="flex items-start justify-between mb-3">
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                    p.active ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'
                  }`}>
                    {p.active ? 'Active' : 'Inactive'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEditPromo(p)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Modifier">
                      <span className="material-symbols-outlined text-sm">edit</span>
                    </button>
                    <button onClick={() => deletePromo(p.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Supprimer">
                      <span className="material-symbols-outlined text-sm">delete</span>
                    </button>
                  </div>
                </div>
                <p className="text-3xl font-black text-emerald-700 mb-2">{p.discount}</p>
                <h3 className="font-bold text-slate-900 mb-1">{p.name}</h3>
                <p className="text-xs text-slate-400 mb-1">
                  Code : <code className="font-mono font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">{p.code}</code>
                </p>
                <p className="text-xs text-slate-400 mb-4">Expire : {p.expires || '—'}</p>
                <button
                  onClick={() => togglePromoActive(p.id)}
                  className={`w-full py-2 rounded-xl text-xs font-bold border transition-colors ${
                    p.active
                      ? 'border-red-200 text-red-600 hover:bg-red-50'
                      : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                  }`}>
                  {p.active ? 'Désactiver' : 'Activer'}
                </button>
              </div>
            ))}

            {/* Carte ajout */}
            <button onClick={openCreatePromo}
              className="border-2 border-dashed border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center gap-3 hover:border-emerald-300 hover:bg-emerald-50/30 transition-all group">
              <span className="material-symbols-outlined text-slate-300 text-3xl group-hover:text-emerald-500 transition-colors">add_circle</span>
              <span className="text-sm text-slate-400 font-medium group-hover:text-emerald-600 transition-colors">Nouvelle promotion</span>
            </button>
          </div>
        )}

        {/* ── Mobile Money ── */}
        {activeTab === 'mobile_money' && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6">
            <h2 className="font-bold text-slate-900 mb-5 flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-emerald-600"
                style={{ fontVariationSettings: "'FILL' 1" }}>phone_android</span>
              Configuration Mobile Money
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mobileMoneyList.map((pm) => (
                <div key={pm.label} className={`flex items-center justify-between p-4 border-2 rounded-xl ${pm.color}`}>
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-slate-600 text-[22px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}>{pm.icon}</span>
                    <div>
                      <p className="font-bold text-slate-900 text-sm">{pm.label}</p>
                      <p className="text-xs text-slate-500">{pm.country}</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => toggleMobileMoney(pm.label)}
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                      pm.active ? 'bg-emerald-600' : 'bg-slate-200'
                    }`}>
                    <span className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm ring-0 transition-transform duration-200 ${
                      pm.active ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─── Modal Forfait (créer / modifier) ─── */}
        {showPlanForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowPlanForm(false)}>
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                <h2 className="font-black text-slate-900 text-lg">
                  {editingPlan ? 'Modifier le forfait' : 'Nouveau forfait'}
                </h2>
                <button onClick={() => setShowPlanForm(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
              <form onSubmit={handleSavePlan} className="p-6 space-y-4">
                {[
                  { key: 'name',          label: 'Nom du forfait *',               placeholder: 'Ex : Elite Pro'                               },
                  { key: 'price',         label: 'Prix (FCFA)',                    placeholder: '95000', type: 'number'                         },
                  { key: 'duration_days', label: 'Durée (jours)',                  placeholder: '30',    type: 'number'                         },
                  { key: 'features',      label: 'Fonctionnalités (séparées par virgule)', placeholder: 'Badge Pro, Propositions illimitées…'   },
                ].map((f) => (
                  <div key={f.key}>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">{f.label}</label>
                    <input type={f.type || 'text'} value={planForm[f.key]}
                      onChange={(e) => setPlanForm((p) => ({ ...p, [f.key]: e.target.value }))}
                      placeholder={f.placeholder}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                  </div>
                ))}
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Description</label>
                  <textarea value={planForm.description}
                    onChange={(e) => setPlanForm((p) => ({ ...p, description: e.target.value }))}
                    rows={2} placeholder="Description courte du forfait…"
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none resize-none text-sm bg-slate-50 focus:bg-white transition-all" />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowPlanForm(false)}
                    className="flex-1 py-2.5 border border-slate-200 rounded-xl font-semibold text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                    Annuler
                  </button>
                  <button type="submit" disabled={savingPlan || !planForm.name.trim()}
                    className="flex-1 py-2.5 bg-emerald-700 text-white rounded-xl font-bold text-sm hover:bg-emerald-800 transition-colors disabled:opacity-60">
                    {savingPlan ? 'Sauvegarde…' : editingPlan ? 'Enregistrer' : 'Créer'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ─── Modal Promotion (créer / modifier) ─── */}
        {showPromoForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowPromoForm(false)}>
            <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center">
                    <span className="material-symbols-outlined text-emerald-700 text-[18px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}>local_offer</span>
                  </div>
                  <h2 className="font-black text-slate-900 text-lg">
                    {editingPromo ? 'Modifier la promotion' : 'Nouvelle promotion'}
                  </h2>
                </div>
                <button onClick={() => setShowPromoForm(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
              <form onSubmit={handleSavePromo} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Nom de la promotion *</label>
                  <input value={promoForm.name}
                    onChange={(e) => setPromoForm((p) => ({ ...p, name: e.target.value }))}
                    required placeholder="Ex : Offre Ramadan Dakar"
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">Réduction *</label>
                    <input value={promoForm.discount}
                      onChange={(e) => setPromoForm((p) => ({ ...p, discount: e.target.value }))}
                      required placeholder="Ex : 20%"
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">Code promo *</label>
                    <input value={promoForm.code}
                      onChange={(e) => setPromoForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                      required placeholder="PROMO20"
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm font-mono bg-slate-50 focus:bg-white transition-all" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Date d'expiration</label>
                  <input type="date" value={promoForm.expires}
                    onChange={(e) => setPromoForm((p) => ({ ...p, expires: e.target.value }))}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div>
                    <p className="text-sm font-semibold text-slate-700">Statut</p>
                    <p className="text-xs text-slate-400 mt-0.5">La promotion sera {promoForm.active ? 'active' : 'inactive'} dès sa création.</p>
                  </div>
                  <button type="button" onClick={() => setPromoForm((p) => ({ ...p, active: !p.active }))}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                      promoForm.active ? 'bg-emerald-600' : 'bg-slate-300'
                    }`}>
                    <span className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm ring-0 transition-transform duration-200 ${
                      promoForm.active ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </button>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowPromoForm(false)}
                    className="flex-1 py-2.5 border border-slate-200 rounded-xl font-semibold text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                    Annuler
                  </button>
                  <button type="submit" disabled={savingPromo || !promoForm.name.trim() || !promoForm.code.trim()}
                    className="flex-1 py-2.5 bg-emerald-700 text-white rounded-xl font-bold text-sm hover:bg-emerald-800 transition-colors disabled:opacity-60">
                    {editingPromo ? 'Enregistrer' : 'Créer la promotion'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
