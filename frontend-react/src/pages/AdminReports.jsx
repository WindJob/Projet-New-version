import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import clsx from 'clsx';
import { adminAPI } from '../services/api';

const URGENCY_CFG = {
  high:   { label: 'Urgent', cls: 'bg-red-50 text-red-600 border-red-200',       dot: 'bg-red-500 animate-pulse' },
  medium: { label: 'Moyen',  cls: 'bg-amber-50 text-amber-600 border-amber-200', dot: 'bg-amber-500'             },
  low:    { label: 'Faible', cls: 'bg-slate-100 text-slate-500 border-slate-200',dot: 'bg-slate-400'             },
};

const STATUS_CFG = {
  open:          { label: 'Ouvert',   cls: 'bg-red-50 text-red-600 border-red-200',            icon: 'error',         iconBg: 'bg-red-100',     iconColor: 'text-red-500'     },
  investigating: { label: 'En cours', cls: 'bg-amber-50 text-amber-600 border-amber-200',      icon: 'manage_search', iconBg: 'bg-amber-100',   iconColor: 'text-amber-600'   },
  resolved:      { label: 'Résolu',   cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',icon: 'check_circle',  iconBg: 'bg-emerald-100', iconColor: 'text-emerald-600' },
  banned:        { label: 'Banni',    cls: 'bg-primary text-white border-primary',          icon: 'block',         iconBg: 'bg-slate-200',   iconColor: 'text-slate-700'   },
};

const FILTER_TABS = [
  { key: 'all',          label: 'Tous'     },
  { key: 'open',         label: 'Ouverts'  },
  { key: 'investigating',label: 'En cours' },
  { key: 'resolved',     label: 'Résolus'  },
];

function InitialAvatar({ name, bg = 'bg-slate-200', text = 'text-slate-700' }) {
  return (
    <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center font-bold text-sm shrink-0 ${text}`}>
      {(name || 'U')[0].toUpperCase()}
    </div>
  );
}

export default function AdminReports() {
  const [reports,   setReports]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [filter,    setFilter]    = useState('all');
  const [selected,  setSelected]  = useState(null);

  const fetchReports = useCallback(async () => {
    setLoading(true); setLoadError(null);
    try {
      const res  = await adminAPI.getReports({ limit: 200 });
      const data = res.data;
      const list = (data.reports || data || []).map((r) => ({
        ...r,
        reporter: r.reporter_name || r.reporter_email || '?',
        reporterEmail: r.reporter_email || '',
        target: r.target_name || r.target_email || '?',
        targetEmail: r.target_email || '',
      }));
      setReports(list);
    } catch {
      setLoadError('Impossible de charger les signalements.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const filtered = filter === 'all' ? reports : reports.filter((r) => r.status === filter);

  const updateStatus = async (id, status) => {
    try {
      await adminAPI.updateReportStatus(id, status);
      setReports((prev) => prev.map((r) => r.id === id ? { ...r, status } : r));
      if (selected?.id === id) setSelected((r) => ({ ...r, status }));
    } catch { /* silencieux */ }
  };

  const stats = {
    total:         reports.length,
    open:          reports.filter((r) => r.status === 'open').length,
    investigating: reports.filter((r) => r.status === 'investigating').length,
    resolved:      reports.filter((r) => r.status === 'resolved').length,
  };

  const sel = selected
    ? reports.find((r) => r.id === selected.id) || selected
    : null;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <main className="ml-60 flex-1 p-8">

        {loadError && (
          <div className="mb-5 flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-700 text-sm">
            <span className="material-symbols-outlined text-[18px] shrink-0" style={{ fontVariationSettings: "'FILL' 1" }}>error</span>
            {loadError}
            <button onClick={fetchReports} className="ml-auto text-red-600 font-semibold hover:underline text-xs">Réessayer</button>
          </div>
        )}
        <div className="mb-8">
          <h1 className="text-3xl font-black text-slate-900 leading-none">Signalements</h1>
          <p className="text-slate-500 mt-1.5 text-sm">Modérez les signalements et protégez la communauté.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total',    value: stats.total,         icon: 'flag',          color: 'bg-slate-700'   },
            { label: 'Ouverts',  value: stats.open,          icon: 'error',         color: 'bg-red-500'     },
            { label: 'En cours', value: stats.investigating, icon: 'manage_search', color: 'bg-amber-500'   },
            { label: 'Résolus',  value: stats.resolved,      icon: 'check_circle',  color: 'bg-emerald-600' },
          ].map((s) => (
            <div key={s.label} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-3 ${s.color}`}>
                <span className="material-symbols-outlined text-white text-[20px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
              </div>
              <p className="text-2xl font-black text-slate-900 leading-none">{s.value}</p>
              <p className="text-xs text-slate-500 font-medium mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Master-detail layout */}
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">

          {/* List panel */}
          <div className="xl:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col">
            {/* Filters header */}
            <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-1.5 flex-wrap">
              {FILTER_TABS.map((f) => {
                const count = f.key === 'all' ? reports.length : reports.filter((r) => r.status === f.key).length;
                return (
                  <button key={f.key} onClick={() => setFilter(f.key)}
                    className={clsx(
                      'flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-colors',
                      filter === f.key
                        ? 'bg-primary text-white border-primary'
                        : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                    )}>
                    {f.label}
                    <span className={clsx(
                      'text-[9px] font-bold px-1.5 py-0.5 rounded-full',
                      filter === f.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                    )}>{count}</span>
                  </button>
                );
              })}
            </div>

            {/* Report list */}
            <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
              {filtered.length === 0 ? (
                <div className="p-10 text-center">
                  <span className="material-symbols-outlined text-3xl text-slate-300 block mb-2">flag_circle</span>
                  <p className="text-sm text-slate-400">Aucun signalement</p>
                </div>
              ) : filtered.map((r) => {
                const u = URGENCY_CFG[r.urgency] || URGENCY_CFG.low;
                const s = STATUS_CFG[r.status]   || STATUS_CFG.open;
                const isSelected = sel?.id === r.id;
                return (
                  <button key={r.id} onClick={() => setSelected(r)}
                    className={clsx(
                      'w-full text-left px-4 py-4 transition-colors hover:bg-slate-50 border-r-2',
                      isSelected
                        ? 'bg-emerald-50/40 border-r-emerald-500'
                        : 'border-r-transparent'
                    )}>
                    <div className="flex items-start gap-3">
                      <div className={clsx('w-9 h-9 rounded-xl flex items-center justify-center shrink-0', s.iconBg)}>
                        <span className={clsx('material-symbols-outlined text-[16px]', s.iconColor)}
                          style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-900 text-sm truncate">{r.target}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {Array.isArray(r.reasons) && r.reasons.length > 0
                            ? r.reasons.join(', ')
                            : r.reason}
                        </p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${u.cls}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${u.dot}`} />
                            {u.label}
                          </span>
                          <span className="text-[10px] text-slate-400">{r.date}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail panel */}
          <div className="xl:col-span-3">
            {!sel ? (
              <div className="bg-white border border-slate-200 rounded-2xl shadow-sm h-full flex flex-col items-center justify-center py-24">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
                  <span className="material-symbols-outlined text-3xl text-slate-400"
                    style={{ fontVariationSettings: "'FILL' 1" }}>flag</span>
                </div>
                <p className="font-bold text-slate-800">Sélectionnez un signalement</p>
                <p className="text-sm text-slate-400 mt-1">pour voir les détails et agir</p>
              </div>
            ) : (() => {
              const u = URGENCY_CFG[sel.urgency] || URGENCY_CFG.low;
              const s = STATUS_CFG[sel.status]   || STATUS_CFG.open;
              return (
                <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">

                  {/* Card header */}
                  <div className="px-6 py-5 border-b border-slate-100">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-mono text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-lg">#{sel.id.toString().padStart(4, '0')}</span>
                          <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border ${s.cls}`}>
                            <span className="material-symbols-outlined text-[11px]"
                              style={{ fontVariationSettings: "'FILL' 1" }}>{s.icon}</span>
                            {s.label}
                          </span>
                        </div>
                        {Array.isArray(sel.reasons) && sel.reasons.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 mb-1">
                            {sel.reasons.map((r) => (
                              <span key={r} className="inline-flex items-center px-2.5 py-0.5 bg-red-50 text-red-700 border border-red-200 rounded-full text-xs font-semibold">{r}</span>
                            ))}
                          </div>
                        ) : (
                          <h2 className="text-lg font-black text-slate-900">{sel.reason}</h2>
                        )}
                        <p className="text-xs text-slate-400 mt-0.5">{sel.date}</p>
                      </div>
                      {(sel.provider_id || sel.target_id) && (
                        <Link
                          to={`/provider/${sel.provider_id || sel.target_id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 text-white rounded-xl text-xs font-bold hover:bg-emerald-800 transition-colors shadow-sm shadow-emerald-700/20">
                          <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>person_search</span>
                          Voir le profil
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="p-6 space-y-5">

                    {/* Reporter / Target grid */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Signalé par</p>
                        <div className="flex items-center gap-2.5">
                          <InitialAvatar name={sel.reporter} bg="bg-blue-100" text="text-blue-700" />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 text-sm truncate">{sel.reporter}</p>
                            <p className="text-xs text-slate-400 truncate">{sel.reporterEmail}</p>
                          </div>
                        </div>
                      </div>
                      <div className="bg-red-50 rounded-xl p-4">
                        <p className="text-[10px] font-bold text-red-400 uppercase tracking-wider mb-3">Utilisateur signalé</p>
                        <div className="flex items-center gap-2.5">
                          <InitialAvatar name={sel.target} bg="bg-red-100" text="text-red-700" />
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-slate-900 text-sm truncate">{sel.target}</p>
                            <p className="text-xs text-slate-400 truncate">{sel.targetEmail}</p>
                          </div>
                          {(sel.provider_id || sel.target_id) && (
                            <Link
                              to={`/provider/${sel.provider_id || sel.target_id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="shrink-0 w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-red-200 text-red-500 hover:bg-red-100 transition-colors"
                              title="Voir le profil">
                              <span className="material-symbols-outlined text-[15px]">open_in_new</span>
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Info grid */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Urgence</p>
                        <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full border ${u.cls}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${u.dot}`} />
                          {u.label}
                        </span>
                      </div>
                      <div className="bg-slate-50 rounded-xl p-4">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Pièces jointes</p>
                        <p className="text-sm font-semibold text-slate-700">{sel.evidence}</p>
                      </div>
                    </div>

                    {/* Description */}
                    <div className="bg-amber-50 border border-amber-100 rounded-xl p-4">
                      <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider mb-2">Description</p>
                      <p className="text-sm text-slate-700 leading-relaxed">{sel.description}</p>
                    </div>

                    {/* Action buttons */}
                    {sel.status === 'resolved' || sel.status === 'banned' ? (
                      <div className={clsx(
                        'rounded-xl p-4 flex items-center gap-3',
                        sel.status === 'resolved' ? 'bg-emerald-50 border border-emerald-100' : 'bg-slate-100 border border-slate-200'
                      )}>
                        <span className={clsx(
                          'material-symbols-outlined text-xl',
                          sel.status === 'resolved' ? 'text-emerald-600' : 'text-slate-500'
                        )} style={{ fontVariationSettings: "'FILL' 1" }}>
                          {sel.status === 'resolved' ? 'check_circle' : 'block'}
                        </span>
                        <div>
                          <p className={clsx('font-bold text-sm', sel.status === 'resolved' ? 'text-emerald-800' : 'text-slate-700')}>
                            {sel.status === 'resolved' ? 'Signalement résolu' : 'Utilisateur banni'}
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {sel.status === 'resolved' ? 'Ce signalement a été traité et fermé.' : 'Cet utilisateur a été banni de la plateforme.'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Actions</p>
                        <div className="grid grid-cols-3 gap-3">
                          {sel.status === 'open' && (
                            <button onClick={() => updateStatus(sel.id, 'investigating')}
                              className="flex flex-col items-center gap-1.5 p-4 rounded-xl bg-amber-50 border border-amber-100 hover:bg-amber-100 transition-colors text-amber-700">
                              <span className="material-symbols-outlined text-xl"
                                style={{ fontVariationSettings: "'FILL' 1" }}>manage_search</span>
                              <span className="text-xs font-bold">Investiguer</span>
                            </button>
                          )}
                          <button onClick={() => updateStatus(sel.id, 'resolved')}
                            className="flex flex-col items-center gap-1.5 p-4 rounded-xl bg-emerald-50 border border-emerald-100 hover:bg-emerald-100 transition-colors text-emerald-700">
                            <span className="material-symbols-outlined text-xl"
                              style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
                            <span className="text-xs font-bold">Résoudre</span>
                          </button>
                          <button onClick={() => updateStatus(sel.id, 'banned')}
                            className="flex flex-col items-center gap-1.5 p-4 rounded-xl bg-red-50 border border-red-100 hover:bg-red-100 transition-colors text-red-600">
                            <span className="material-symbols-outlined text-xl"
                              style={{ fontVariationSettings: "'FILL' 1" }}>block</span>
                            <span className="text-xs font-bold">Bannir</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </main>
    </div>
  );
}
