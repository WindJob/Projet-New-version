import React, { useState } from 'react';
import Sidebar from '../components/Sidebar';
import clsx from 'clsx';

const PROGRESS_BY_STATUS = {
  active:    65,
  scheduled: 0,
  draft:     0,
  ended:     100,
};

const MOCK_CAMPAIGNS = [
  { id: 1, name: 'Lancement Abidjan 2026',  type: 'Acquisition',  target: 'Nouveaux prestataires CI',  status: 'active',    start: '01 Mai 2026',  end: '31 Mai 2026',  budget: 500000 },
  { id: 2, name: 'Ramadan Deals Dakar',      type: 'Promotion',    target: 'Clients SN',                status: 'scheduled', start: '20 Mars 2026', end: '20 Avr. 2026', budget: 250000 },
  { id: 3, name: 'Rentrée Pro Cameroun',     type: 'Fidélisation', target: 'Prestataires actifs CM',    status: 'draft',     start: '01 Sept. 2026',end: '30 Sept. 2026',budget: 150000 },
];

const UPCOMING_EVENTS = [
  { date: '15 Juin',  title: 'Fête du Travail CI',         type: 'Événement national' },
  { date: '01 Juil.', title: 'Jour Anniversaire Ghana',     type: 'Fête nationale'     },
  { date: '14 Juil.', title: "Fête de l'Indépendance SN",  type: 'Fête nationale'     },
];

const STATUS_CFG = {
  active:    { label: 'Active',    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500 animate-pulse', bar: 'bg-emerald-500' },
  scheduled: { label: 'Planifiée', cls: 'bg-blue-50 text-blue-600 border-blue-200',          dot: 'bg-blue-500',                  bar: 'bg-blue-400'    },
  draft:     { label: 'Brouillon', cls: 'bg-slate-100 text-slate-500 border-slate-200',      dot: 'bg-slate-400',                 bar: 'bg-slate-300'   },
  ended:     { label: 'Terminée',  cls: 'bg-slate-50 text-slate-400 border-slate-200',       dot: 'bg-slate-300',                 bar: 'bg-slate-300'   },
};

const TYPE_CFG = {
  'Acquisition':  { cls: 'bg-violet-50 text-violet-700' },
  'Promotion':    { cls: 'bg-amber-50 text-amber-700'   },
  'Fidélisation': { cls: 'bg-blue-50 text-blue-700'     },
  'Événement':    { cls: 'bg-rose-50 text-rose-700'     },
};

const STATS_SUB = {
  'Total campagnes': 'Toutes catégories',
  'Actives':         'En cours de diffusion',
  'Budget total':    'Toutes campagnes cumulées',
};

const PERF_METRICS = [
  { label: 'Taux de conversion',    value: '12,4 %', pct: 12.4, icon: 'trending_up', color: 'text-emerald-600', bar: 'bg-emerald-500' },
  { label: 'Nouvelles inscriptions', value: '148',    pct: 59.2, icon: 'person_add',  color: 'text-blue-600',   bar: 'bg-blue-500'    },
  { label: 'ROI estimé',            value: '+32 %',  pct: 32,   icon: 'payments',    color: 'text-violet-600', bar: 'bg-violet-500'  },
];

export default function AdminCampaigns() {
  const [campaigns, setCampaigns] = useState(MOCK_CAMPAIGNS);
  const [showForm,  setShowForm]  = useState(false);
  const [form,      setForm]      = useState({ name: '', type: 'Acquisition', target: '', start: '', end: '', budget: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    setCampaigns((prev) => [
      ...prev,
      { ...form, id: Date.now(), status: 'draft', budget: parseFloat(form.budget) || 0 },
    ]);
    setShowForm(false);
    setForm({ name: '', type: 'Acquisition', target: '', start: '', end: '', budget: '' });
  };

  const stats = {
    total:  campaigns.length,
    active: campaigns.filter((c) => c.status === 'active').length,
    budget: campaigns.reduce((a, c) => a + (c.budget || 0), 0),
  };

  const statCards = [
    { label: 'Total campagnes', value: stats.total,                                        icon: 'campaign',    color: 'bg-slate-700'   },
    { label: 'Actives',          value: stats.active,                                       icon: 'play_circle', color: 'bg-emerald-600' },
    { label: 'Budget total',     value: `${stats.budget.toLocaleString('fr-FR')} F`,        icon: 'payments',    color: 'bg-violet-500'  },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="ml-60 flex-1 p-8">

        {/* Header */}
        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-3xl font-black text-slate-900 leading-none">Campagnes & Événements</h1>
            <p className="text-slate-500 mt-1.5 text-sm">Planifiez et gérez vos campagnes marketing sur la plateforme.</p>
          </div>
          <button onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-emerald-700 text-white rounded-xl font-bold text-sm hover:bg-emerald-800 transition-colors shadow-sm">
            <span className="material-symbols-outlined text-[18px]">add</span>
            Nouvelle campagne
          </button>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {statCards.map((s) => (
            <div key={s.label} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow flex items-center gap-4">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${s.color}`}>
                <span className="material-symbols-outlined text-white text-[20px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
              </div>
              <div>
                <p className="text-xl font-black text-slate-900 leading-none">{s.value}</p>
                <p className="text-xs font-semibold text-slate-600 mt-0.5">{s.label}</p>
                <p className="text-[10px] text-slate-400">{STATS_SUB[s.label]}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

          {/* Campaign cards */}
          <div className="xl:col-span-2 space-y-4">
            {campaigns.map((c) => {
              const st = STATUS_CFG[c.status] || STATUS_CFG.draft;
              const tp = TYPE_CFG[c.type]     || { cls: 'bg-slate-100 text-slate-600' };
              const progress = PROGRESS_BY_STATUS[c.status] ?? 0;
              return (
                <div key={c.id}
                  className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-full border ${st.cls}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${tp.cls}`}>{c.type}</span>
                      </div>
                      <h3 className="font-bold text-slate-900 text-base">{c.name}</h3>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-3">
                      <button className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                        <span className="material-symbols-outlined text-sm">edit</span>
                      </button>
                      <button onClick={() => setCampaigns((prev) => prev.filter((x) => x.id !== c.id))}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <span className="material-symbols-outlined text-sm">delete</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    {[
                      { label: 'Audience cible', value: c.target,                                           icon: 'group'         },
                      { label: 'Date début',      value: c.start,                                            icon: 'event'         },
                      { label: 'Date fin',        value: c.end,                                              icon: 'event_upcoming'},
                      { label: 'Budget',          value: `${(c.budget || 0).toLocaleString('fr-FR')} FCFA`, icon: 'payments'      },
                    ].map((item) => (
                      <div key={item.label} className="bg-slate-50 border border-slate-100 p-3 rounded-xl">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="material-symbols-outlined text-slate-400 text-[12px]">{item.icon}</span>
                          <p className="text-[10px] text-slate-400 uppercase font-bold">{item.label}</p>
                        </div>
                        <p className="font-semibold text-slate-800 text-xs">{item.value}</p>
                      </div>
                    ))}
                  </div>

                  {/* Progress bar */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Progression</p>
                      <p className="text-[10px] font-bold text-slate-500">{progress}%</p>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={clsx('h-full rounded-full transition-all duration-500', st.bar)}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            {campaigns.length === 0 && (
              <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-16 text-center">
                <span className="material-symbols-outlined text-4xl text-slate-300"
                  style={{ fontVariationSettings: "'FILL' 1" }}>campaign</span>
                <p className="text-slate-400 text-sm mt-3">Aucune campagne créée</p>
              </div>
            )}
          </div>

          {/* Right sidebar */}
          <div className="space-y-5">

            {/* Performance */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <h3 className="font-bold text-slate-900 text-sm mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] text-emerald-600"
                  style={{ fontVariationSettings: "'FILL' 1" }}>trending_up</span>
                Performance globale
              </h3>
              {PERF_METRICS.map((item) => (
                <div key={item.label} className="py-2.5 border-b border-slate-50 last:border-0">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className={`material-symbols-outlined text-[15px] ${item.color}`}
                        style={{ fontVariationSettings: "'FILL' 1" }}>{item.icon}</span>
                      <span className="text-xs text-slate-600">{item.label}</span>
                    </div>
                    <span className={`font-black text-sm ${item.color}`}>{item.value}</span>
                  </div>
                  <div className="h-1 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={clsx('h-full rounded-full', item.bar)}
                      style={{ width: `${Math.min(item.pct, 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Upcoming events */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <h3 className="font-bold text-slate-900 text-sm mb-4 flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] text-amber-500"
                  style={{ fontVariationSettings: "'FILL' 1" }}>event</span>
                Événements à venir
              </h3>
              <div className="space-y-3">
                {UPCOMING_EVENTS.map((ev) => (
                  <div key={ev.title} className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                      <span className="text-xs font-black text-emerald-700 leading-tight text-center">{ev.date}</span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 text-xs truncate">{ev.title}</p>
                      <p className="text-[10px] text-slate-400">{ev.type}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

        {/* Form modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
            <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[18px] text-emerald-600"
                      style={{ fontVariationSettings: "'FILL' 1" }}>campaign</span>
                  </div>
                  <h2 className="font-black text-slate-900 text-lg">Nouvelle campagne</h2>
                </div>
                <button onClick={() => setShowForm(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100 transition-colors">
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Nom de la campagne *</label>
                  <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    required placeholder="Ex : Promotion Été Dakar"
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">Type</label>
                    <select value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all">
                      {['Acquisition', 'Promotion', 'Fidélisation', 'Événement'].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">Budget (FCFA)</label>
                    <input type="number" value={form.budget}
                      onChange={(e) => setForm((f) => ({ ...f, budget: e.target.value }))}
                      placeholder="250000"
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">Date début</label>
                    <input type="date" value={form.start}
                      onChange={(e) => setForm((f) => ({ ...f, start: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1.5">Date fin</label>
                    <input type="date" value={form.end}
                      onChange={(e) => setForm((f) => ({ ...f, end: e.target.value }))}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">Audience cible</label>
                  <input value={form.target} onChange={(e) => setForm((f) => ({ ...f, target: e.target.value }))}
                    placeholder="Ex : Prestataires CI et SN"
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-200 focus:border-emerald-400 outline-none text-sm bg-slate-50 focus:bg-white transition-all" />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowForm(false)}
                    className="flex-1 py-2.5 border border-slate-200 rounded-xl font-semibold text-sm text-slate-700 hover:bg-slate-50 transition-colors">
                    Annuler
                  </button>
                  <button type="submit"
                    className="flex-1 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white rounded-xl font-bold text-sm hover:from-emerald-700 hover:to-emerald-800 transition-all shadow-sm">
                    Créer la campagne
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
